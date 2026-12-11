import { describe, expect, it } from "vitest";
import { findAsync } from "./find-async.js";

describe("findAsync", () => {
    it("counts a truthy predicate result as a match", async () => {
        // A JavaScript caller can return any value; truthy counts, as in Array methods.
        const predicate = (async (item: number) => item % 2) as unknown as (
            item: number,
        ) => Promise<boolean>;
        await expect(findAsync({ array: [2, 4, 5], predicate })).resolves.toBe(
            5,
        );
    });

    it("returns the first match in input order", async () => {
        await expect(
            findAsync({
                array: ["a", "b"],
                predicate: async (item) => {
                    if (item === "b") return true;
                    await new Promise((resolve) => {
                        setTimeout(resolve, 15);
                    });
                    return true;
                },
            }),
        ).resolves.toBe("a");
    });

    it("returns undefined when nothing matches", async () => {
        await expect(
            findAsync({ array: [1, 2], predicate: async () => false }),
        ).resolves.toBeUndefined();
        await expect(
            findAsync({ array: [], predicate: async () => true }),
        ).resolves.toBeUndefined();
    });

    it("rejects when the predicate throws", async () => {
        await expect(
            findAsync({
                array: [1],
                predicate: async () => {
                    throw new Error("fail");
                },
            }),
        ).rejects.toThrow("fail");
    });
});

describe("findAsync options and failures", () => {
    const run = (input: {
        array: unknown;
        worker: unknown;
        options?: Record<string, unknown>;
    }): Promise<unknown> =>
        findAsync({
            array: input.array,
            predicate: input.worker,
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

    it("rejects with a TypeError naming predicate when it is not a function", async () => {
        await expect(
            run({ array: [1], worker: "not a function" }),
        ).rejects.toThrow("predicate");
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

    it("rejects with the first failure by default", async () => {
        const failure = new Error("first failure");

        await expect(
            run({
                array: [1, 2],
                worker: async () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);
    });

    it("collects every failure into an AggregateError when stopOnError is false", async () => {
        const failure = new Error("always fails");
        const rejection: unknown = await run({
            array: [1, 2],
            worker: async () => {
                throw failure;
            },
            options: { stopOnError: false },
        }).catch((error: unknown) => error);

        expect(rejection).toBeInstanceOf(AggregateError);
        expect((rejection as AggregateError).errors).toEqual([
            failure,
            failure,
        ]);
    });
});

describe("findAsync without an arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
    ])("rejects with a type error for $scenario", async ({ input }) => {
        await expect(findAsync(input as never)).rejects.toThrow(TypeError);
    });

    it("asks for the arguments object when given a bare array", async () => {
        await expect(findAsync([1] as never)).rejects.toThrow(
            new TypeError(
                'findAsync: expected "arguments" to be an arguments object such as { array, predicate }, not a bare array, but received an array of length 1.',
            ),
        );
    });
});

describe("findAsync when the predicate changes the array", () => {
    it("returns the item the predicate tested, not a later replacement", async () => {
        await expect(
            findAsync({
                array: [1, 2, 3],
                concurrency: 1,
                predicate: (item, index, array) => {
                    if (index === 2) (array as unknown[])[0] = "X";
                    return item === 1;
                },
            }),
        ).resolves.toBe(1);
    });

    it("keeps a match when the array shrinks during the run", async () => {
        await expect(
            findAsync({
                array: [1, 2, 3, 4],
                predicate: async (_item, index, array) => {
                    if (index === 3) {
                        await Promise.resolve();
                        (array as number[]).length = 1;
                    }
                    return index === 2;
                },
            }),
        ).resolves.toBe(3);
    });
});
