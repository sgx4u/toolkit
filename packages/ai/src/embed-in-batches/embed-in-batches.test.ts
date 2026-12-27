import { describe, expect, it, vi } from "vitest";
import { embedInBatches } from "./embed-in-batches.js";

const texts = ["a", "bb", "ccc", "dddd", "eeeee"];

/** A vector of the length of each text. */
async function embed(batch: string[]): Promise<number[][]> {
    return batch.map((text) => [text.length]);
}

describe("embedInBatches", () => {
    it("batches and keeps the order", async () => {
        const run = vi.fn(async (batch: string[]) => {
            // Later batches answer first.
            await new Promise((resolve) =>
                setTimeout(resolve, 10 - batch[0]!.length),
            );
            return embed(batch);
        });
        await expect(
            embedInBatches({ texts, embed: run, maxItems: 2 }),
        ).resolves.toEqual([[1], [2], [3], [4], [5]]);
        expect(run.mock.calls.map(([batch]) => batch)).toEqual([
            ["a", "bb"],
            ["ccc", "dddd"],
            ["eeeee"],
        ]);
    });

    it("keeps the batches within maxTokens", async () => {
        const run = vi.fn(embed);
        await embedInBatches({
            texts,
            embed: run,
            maxTokens: 6,
            countTokens: (text) => text.length,
        });
        expect(run.mock.calls.map(([batch]) => batch)).toEqual([
            ["a", "bb", "ccc"],
            ["dddd"],
            ["eeeee"],
        ]);
    });

    it("estimates tokens and takes Infinity items", async () => {
        const run = vi.fn(embed);
        await embedInBatches({
            texts,
            embed: run,
            maxTokens: 1000,
            maxItems: Number.POSITIVE_INFINITY,
        });
        await embedInBatches({
            texts,
            embed: run,
            maxItems: Number.POSITIVE_INFINITY,
        });
        expect(run).toHaveBeenCalledTimes(2);
    });

    it("runs at most concurrency calls at once", async () => {
        let active = 0;
        let most = 0;
        await embedInBatches({
            texts,
            maxItems: 1,
            concurrency: 2,
            embed: async (batch) => {
                most = Math.max(most, (active += 1));
                await Promise.resolve();
                active -= 1;
                return embed(batch);
            },
        });
        expect(most).toBe(2);
    });

    it("calls nothing for no texts", async () => {
        const run = vi.fn(embed);
        await expect(
            embedInBatches({ texts: [], embed: run }),
        ).resolves.toEqual([]);
        expect(run).not.toHaveBeenCalled();
    });

    it("tries a batch again", async () => {
        vi.useFakeTimers();
        let calls = 0;
        const result = embedInBatches({
            texts: ["a"],
            maximumAttempts: 2,
            embed: async (batch) => {
                calls += 1;
                if (calls === 1) throw new Error("busy");
                return embed(batch);
            },
        });
        await vi.runAllTimersAsync();
        await expect(result).resolves.toEqual([[1]]);
        vi.useRealTimers();
    });

    it("stops the other calls when one fails", async () => {
        const signals: AbortSignal[] = [];
        const run = vi.fn(
            (batch: string[], { signal }: { signal: AbortSignal }) => {
                signals.push(signal);
                return batch[0] === "a"
                    ? new Promise<number[][]>(() => undefined)
                    : Promise.reject(new Error("down"));
            },
        );
        await expect(
            embedInBatches({ texts, embed: run, maxItems: 1, concurrency: 2 }),
        ).rejects.toThrow("down");
        expect(run).toHaveBeenCalledTimes(2);
        expect(signals[0]!.aborted).toBe(true);
    });

    it("rejects with the reason of the signal", async () => {
        const controller = new AbortController();
        const result = embedInBatches({
            texts,
            signal: controller.signal,
            embed: () => new Promise<number[][]>(() => undefined),
        });
        controller.abort("stopped");
        await expect(result).rejects.toBe("stopped");

        const run = vi.fn(embed);
        await expect(
            embedInBatches({
                texts,
                embed: run,
                signal: AbortSignal.abort("over"),
            }),
        ).rejects.toBe("over");
        expect(run).not.toHaveBeenCalled();
    });

    it("refuses a wrong number or length of vectors", async () => {
        await expect(
            embedInBatches({ texts, embed: async () => [[1]] }),
        ).rejects.toThrow(
            new RangeError(
                "embedInBatches: embed must return one vector for each text, received 1 for 5",
            ),
        );
        await expect(
            embedInBatches({
                texts,
                maxItems: 1,
                embed: async (batch) => [new Array(batch[0]!.length).fill(0)],
            }),
        ).rejects.toThrow(RangeError);
    });

    it.each([
        [{ maxItems: 0 }],
        [{ concurrency: 0 }],
        [{ maximumAttempts: 1.5 }],
        [{ maxTokens: 0 }],
        [{ maxTokens: Number.POSITIVE_INFINITY }],
        [{ maxTokens: 1, countTokens: (text: string) => text.length }],
    ])("throws for %o", async (options) => {
        await expect(
            embedInBatches({ texts, embed, ...options }),
        ).rejects.toThrow(RangeError);
    });

    it("names itself when a text is over maxTokens", async () => {
        await expect(
            embedInBatches({
                texts: ["a", "bbb"],
                embed,
                maxTokens: 2,
                countTokens: (text) => text.length,
            }),
        ).rejects.toThrow(
            new RangeError(
                "embedInBatches: maxTokens must be at least the token count of the item at index 1, received 2",
            ),
        );
    });

    it("passes on an error of countTokens as it is", async () => {
        const failure = new RangeError("no tokenizer");
        await expect(
            embedInBatches({
                texts: ["a"],
                embed,
                maxTokens: 2,
                countTokens: () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);
    });
});
