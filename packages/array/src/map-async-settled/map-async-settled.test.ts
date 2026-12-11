import { describe, expect, it } from "vitest";
import { mapAsyncSettled } from "./map-async-settled.js";

describe("mapAsyncSettled", () => {
    it("captures fulfilments and rejections without rejecting", async () => {
        const outcomes = await mapAsyncSettled({
            array: [1, 2, 3],
            mapper: async (item) => {
                if (item === 2) {
                    throw new Error("nope");
                }
                return item;
            },
        });
        expect(outcomes[0]).toEqual({ status: "fulfilled", value: 1 });
        expect(outcomes[1]?.status).toBe("rejected");
        expect(outcomes[2]).toEqual({ status: "fulfilled", value: 3 });
        if (outcomes[1]?.status === "rejected") {
            expect(outcomes[1].reason).toBeInstanceOf(Error);
        }
    });

    it("rejects for a bad array, a bad mapper, or an aborted signal", async () => {
        await expect(
            mapAsyncSettled({
                array: "no" as never,
                mapper: async (item) => item,
            }),
        ).rejects.toBeInstanceOf(TypeError);
        await expect(
            mapAsyncSettled({ array: [1], mapper: null as never }),
        ).rejects.toBeInstanceOf(TypeError);
        const controller = new AbortController();
        controller.abort();
        await expect(
            mapAsyncSettled({
                array: [1],
                mapper: async (item) => item,
                signal: controller.signal,
            }),
        ).rejects.toBe(controller.signal.reason);
    });
});

describe("mapAsyncSettled options and failures", () => {
    const run = (input: {
        array: unknown;
        worker: unknown;
        options?: Record<string, unknown>;
    }): Promise<unknown> =>
        mapAsyncSettled({
            array: input.array,
            mapper: input.worker,
            ...input.options,
        } as never);
    const alwaysTrue = async (): Promise<boolean> => true;

    it("rejects with a TypeError when array is not an array", async () => {
        await expect(
            run({ array: "abc", worker: alwaysTrue }),
        ).rejects.toBeInstanceOf(TypeError);
        await expect(
            run({ array: undefined, worker: alwaysTrue }),
        ).rejects.toBeInstanceOf(TypeError);
    });

    it("rejects with a TypeError naming mapper when it is not a function", async () => {
        await expect(
            run({ array: [1], worker: "not a function" }),
        ).rejects.toThrow("mapper");
    });

    it.each([
        { scenario: "zero", concurrency: 0 },
        { scenario: "negative", concurrency: -1 },
        { scenario: "fractional", concurrency: 1.5 },
        { scenario: "NaN", concurrency: Number.NaN },
        { scenario: "a string", concurrency: "2" },
    ])("rejects when concurrency is $scenario", async ({ concurrency }) => {
        await expect(
            run({ array: [1], worker: alwaysTrue, options: { concurrency } }),
        ).rejects.toBeInstanceOf(Error);
    });

    it("rejects with a TypeError when stopOnError is not a boolean", async () => {
        await expect(
            run({
                array: [1],
                worker: alwaysTrue,
                options: { stopOnError: "yes" },
            }),
        ).rejects.toBeInstanceOf(TypeError);
    });

    it("rejects with the abort reason when the signal is already aborted", async () => {
        const controller = new AbortController();
        const reason = new Error("stopped before start");
        controller.abort(reason);

        await expect(
            run({
                array: [1],
                worker: alwaysTrue,
                options: { signal: controller.signal },
            }),
        ).rejects.toBe(reason);
    });

    it("rejects an empty array with the abort reason when the signal is already aborted", async () => {
        const controller = new AbortController();
        const reason = new Error("stopped before start");
        controller.abort(reason);

        await expect(
            run({
                array: [],
                worker: alwaysTrue,
                options: { signal: controller.signal },
            }),
        ).rejects.toBe(reason);
    });

    it("never runs more workers at once than concurrency allows", async () => {
        let running = 0;
        let highestRunning = 0;
        const worker = async (): Promise<boolean> => {
            running += 1;
            highestRunning = Math.max(highestRunning, running);
            await new Promise((resolve) => setTimeout(resolve, 1));
            running -= 1;

            return true;
        };

        await run({
            array: [1, 2, 3, 4, 5, 6],
            worker,
            options: { concurrency: 2 },
        });

        expect(highestRunning).toBeLessThanOrEqual(2);
    });

    it("accepts an infinite concurrency and an empty array", async () => {
        await expect(
            run({
                array: [],
                worker: alwaysTrue,
                options: { concurrency: Number.POSITIVE_INFINITY },
            }),
        ).resolves.not.toThrow();
    });

    it("does not change the input array", async () => {
        const array = Object.freeze([1, 2, 3]);

        await run({ array, worker: alwaysTrue });

        expect(array).toEqual([1, 2, 3]);
    });

    it("reports each failure instead of rejecting", async () => {
        const failure = new Error("bad item");

        await expect(
            mapAsyncSettled({
                array: [1, 2],
                mapper: async (item: number) => {
                    if (item === 2) throw failure;

                    return item * 10;
                },
            }),
        ).resolves.toEqual([
            { status: "fulfilled", value: 10 },
            { status: "rejected", reason: failure },
        ]);
    });
});

describe("mapAsyncSettled without an arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
    ])("rejects with a type error for $scenario", async ({ input }) => {
        await expect(mapAsyncSettled(input as never)).rejects.toThrow(
            TypeError,
        );
    });

    it("asks for the arguments object when given a bare array", async () => {
        await expect(mapAsyncSettled([1] as never)).rejects.toThrow(
            new TypeError(
                'mapAsyncSettled: expected "arguments" to be an arguments object such as { array, mapper }, not a bare array, but received an array of length 1.',
            ),
        );
    });
});
