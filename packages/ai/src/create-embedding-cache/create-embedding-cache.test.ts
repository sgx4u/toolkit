import { describe, expect, it, vi } from "vitest";
import { embedInBatches } from "../embed-in-batches/embed-in-batches.js";
import { createEmbeddingCache } from "./create-embedding-cache.js";

/** An `embed` that records its calls. */
function spyEmbed() {
    return vi.fn(async (texts: string[]) => texts.map((text) => [text.length]));
}

describe("createEmbeddingCache", () => {
    it("embeds only the misses, each once, in order", async () => {
        const embed = spyEmbed();
        const cached = createEmbeddingCache({ embed, model: "m" });

        await expect(cached(["a", "bb", "a"])).resolves.toEqual([
            [1],
            [2],
            [1],
        ]);
        await expect(cached(["ccc", "a"])).resolves.toEqual([[3], [1]]);
        await expect(cached(["a"])).resolves.toEqual([[1]]);
        await expect(cached([])).resolves.toEqual([]);
        expect(embed.mock.calls.map(([texts]) => texts)).toEqual([
            ["a", "bb"],
            ["ccc"],
        ]);
    });

    it("keys by model, dimensions and text", async () => {
        const store = new Map<string, number[]>();
        const embed = spyEmbed();
        for (const options of [
            { model: "m" },
            { model: "n" },
            { model: "m", dimensions: 1 },
        ]) {
            await createEmbeddingCache({ embed, store, ...options })(["a"]);
        }
        expect(Array.from(store.keys())).toEqual([
            '["m",null,"a"]',
            '["n",null,"a"]',
            '["m",1,"a"]',
        ]);
    });

    it("takes an async store that answers out of order", async () => {
        const entries = new Map<string, Float32Array>([
            ['["m",null,"b"]', Float32Array.of(9)],
        ]);
        const embed = vi.fn(async (texts: string[]) =>
            texts.map((text) => Float32Array.of(text.charCodeAt(0))),
        );
        const cached = createEmbeddingCache({
            embed,
            model: "m",
            store: {
                get: async (key) => {
                    await new Promise((resolve) =>
                        setTimeout(resolve, key.includes("a") ? 5 : 0),
                    );
                    return entries.get(key) ?? null;
                },
                set: async (key, vector) => entries.set(key, vector),
            },
        });
        await expect(cached(["a", "b", "c"])).resolves.toEqual([
            Float32Array.of(97),
            Float32Array.of(9),
            Float32Array.of(99),
        ]);
        expect(embed.mock.calls[0]![0]).toEqual(["a", "c"]);
        expect(entries.size).toBe(3);
    });

    it("returns copies", async () => {
        const cached = createEmbeddingCache({ embed: spyEmbed(), model: "m" });
        const [first] = await cached(["a"]);
        first![0] = 100;
        await expect(cached(["a"])).resolves.toEqual([[1]]);
    });

    it("drops the entry used longest ago", async () => {
        const embed = spyEmbed();
        const cached = createEmbeddingCache({
            embed,
            model: "m",
            maximumEntries: 2,
        });
        await cached(["a"]);
        await cached(["bb"]);
        await cached(["a"]);
        await cached(["ccc"]);
        await cached(["a"]);
        expect(embed).toHaveBeenCalledTimes(3);
        await cached(["bb"]);
        expect(embed).toHaveBeenCalledTimes(4);
    });

    it("serves embedInBatches and passes its signal", async () => {
        const embed = vi.fn(
            async (texts: string[], _context: { signal: AbortSignal }) =>
                texts.map((text) => [text.length]),
        );
        const cached = createEmbeddingCache({ embed, model: "m" });
        const controller = new AbortController();
        await expect(
            embedInBatches({
                texts: ["a", "bb"],
                embed: cached,
                signal: controller.signal,
            }),
        ).resolves.toEqual([[1], [2]]);
        controller.abort("stop");
        expect(embed.mock.calls[0]![1].signal.aborted).toBe(true);
        await expect(cached(["x"], { signal: controller.signal })).rejects.toBe(
            "stop",
        );
    });

    it("keeps nothing of a bad answer", async () => {
        const store = new Map<string, number[]>();
        const short = createEmbeddingCache({
            embed: async () => [],
            model: "m",
            store,
        });
        await expect(short(["a"])).rejects.toThrow(RangeError);
        const wrong = createEmbeddingCache({
            embed: spyEmbed(),
            model: "m",
            dimensions: 2,
            store,
        });
        await expect(wrong(["a"])).rejects.toThrow(
            new RangeError(
                "createEmbeddingCache: vectors must have the same length, received 2 and 1",
            ),
        );
        expect(store.size).toBe(0);
    });

    it("refuses a stored vector of another length", async () => {
        const cached = createEmbeddingCache({
            embed: spyEmbed(),
            model: "m",
            store: new Map([['["m",null,"a"]', [1, 2]]]),
        });
        await expect(cached(["a", "b"])).rejects.toThrow(RangeError);
    });

    it.each([
        [{ maximumEntries: 0 }],
        [{ dimensions: 0 }],
        [{ dimensions: 1.5 }],
    ])("throws for %o", (options) => {
        expect(() =>
            createEmbeddingCache({
                embed: spyEmbed(),
                model: "m",
                ...options,
            }),
        ).toThrow(RangeError);
    });

    it("rejects on an abort while embed ignores the signal", async () => {
        const controller = new AbortController();
        const embed = vi.fn(() => new Promise<number[][]>(() => undefined));
        const cached = createEmbeddingCache({ embed, model: "m" });
        const result = cached(["a"], { signal: controller.signal });
        await vi.waitFor(() => expect(embed).toHaveBeenCalled());
        controller.abort("stop");
        await expect(result).rejects.toBe("stop");
    });

    it("does not call embed after an abort during a read", async () => {
        const controller = new AbortController();
        const embed = spyEmbed();
        const cached = createEmbeddingCache({
            embed,
            model: "m",
            store: {
                get: async () => {
                    controller.abort("stop");
                    return undefined;
                },
                set: () => undefined,
            },
        });
        await expect(cached(["a"], { signal: controller.signal })).rejects.toBe(
            "stop",
        );
        expect(embed).not.toHaveBeenCalled();
    });

    it.each(["get", "set"] as const)(
        "rejects on an abort while %s of the store never answers",
        async (method) => {
            const controller = new AbortController();
            const call = vi.fn(() => new Promise<undefined>(() => undefined));
            const cached = createEmbeddingCache({
                embed: spyEmbed(),
                model: "m",
                store: {
                    get: () => undefined,
                    set: () => undefined,
                    [method]: call,
                },
            });
            const result = cached(["a"], { signal: controller.signal });
            await vi.waitFor(() => expect(call).toHaveBeenCalled());
            controller.abort("stop");
            await expect(result).rejects.toBe("stop");
        },
    );

    it("leaves no rejection unhandled when get also throws", async () => {
        const unhandled = vi.fn();
        process.on("unhandledRejection", unhandled);
        const cached = createEmbeddingCache({
            embed: spyEmbed(),
            model: "m",
            store: {
                get: (key) => {
                    if (key.includes('"b"')) throw new Error("thrown");

                    return Promise.reject(new Error("rejected"));
                },
                set: () => undefined,
            },
        });
        await expect(cached(["a", "b"])).rejects.toThrow();
        await new Promise((resolve) => setTimeout(resolve, 0));
        process.off("unhandledRejection", unhandled);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it("rejects on an abort during a write", async () => {
        const controller = new AbortController();
        const cached = createEmbeddingCache({
            embed: spyEmbed(),
            model: "m",
            store: {
                get: () => undefined,
                set: () => controller.abort("stop"),
            },
        });
        await expect(cached(["a"], { signal: controller.signal })).rejects.toBe(
            "stop",
        );
    });
});
