import { describe, expect, it } from "vitest";
import { mapAsync } from "./map-async.js";

function delay(milliseconds: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, milliseconds);
    });
}

describe("mapAsync", () => {
    it("preserves input order", async () => {
        const values = await mapAsync({
            array: [1, 2, 3],
            mapper: async (item) => {
                await delay((4 - item) * 5);
                return item * 2;
            },
        });
        expect(values).toEqual([2, 4, 6]);
    });

    it("never exceeds the concurrency limit", async () => {
        let inFlight = 0;
        let maxInFlight = 0;
        const values = Object.freeze([1, 2, 3, 4, 5, 6]);
        const mapped = await mapAsync({
            array: values,
            concurrency: 2,
            mapper: async (item) => {
                inFlight += 1;
                maxInFlight = Math.max(maxInFlight, inFlight);
                await delay(5);
                inFlight -= 1;
                return item;
            },
        });
        expect(maxInFlight).toBeLessThanOrEqual(2);
        expect(maxInFlight).toBeGreaterThan(1);
        expect(mapped).toEqual([1, 2, 3, 4, 5, 6]);
        expect(values).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it("starts items sequentially when concurrency is 1", async () => {
        const starts: number[] = [];
        await mapAsync({
            array: [1, 2, 3],
            concurrency: 1,
            mapper: async (item) => {
                starts.push(item);
                await delay(5);
                return item;
            },
        });
        expect(starts).toEqual([1, 2, 3]);
    });

    it("rejects when the signal is already aborted", async () => {
        const controller = new AbortController();
        controller.abort();
        await expect(
            mapAsync({
                array: [1],
                mapper: async (item) => item,
                signal: controller.signal,
            }),
        ).rejects.toBe(controller.signal.reason);
    });

    it("rejects when the signal aborts during the first item", async () => {
        const controller = new AbortController();
        const reason = new Error("stop");
        await expect(
            mapAsync({
                array: [1, 2, 3],
                mapper: async (item) => {
                    if (item === 1) {
                        controller.abort(reason);
                    }
                    await delay(10);
                    return item;
                },
                signal: controller.signal,
            }),
        ).rejects.toBe(reason);
    });

    it("rejects on the first mapper failure by default", async () => {
        await expect(
            mapAsync({
                array: [1, 2, 3],
                mapper: async (item) => {
                    if (item === 2) {
                        throw new Error("fail");
                    }
                    return item;
                },
            }),
        ).rejects.toThrow("fail");
    });

    it("rejects with AggregateError when stopOnError is false", async () => {
        await expect(
            mapAsync({
                array: [1, 2],
                stopOnError: false,
                mapper: async (item) => {
                    throw new Error(`fail-${item}`);
                },
            }),
        ).rejects.toBeInstanceOf(AggregateError);
    });

    it("rejects when array, mapper, or concurrency is unusable", async () => {
        await expect(
            mapAsync({ array: "no" as never, mapper: async (item) => item }),
        ).rejects.toBeInstanceOf(TypeError);
        await expect(
            mapAsync({ array: [1], mapper: "no" as never }),
        ).rejects.toBeInstanceOf(TypeError);
        await expect(
            mapAsync({
                array: [1],
                mapper: async (item) => item,
                concurrency: 0,
            }),
        ).rejects.toBeInstanceOf(RangeError);
    });
});

describe("mapAsync options and failures", () => {
    const run = (input: {
        array: unknown;
        worker: unknown;
        options?: Record<string, unknown>;
    }): Promise<unknown> =>
        mapAsync({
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

describe("mapAsync without an arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
    ])("rejects with a type error for $scenario", async ({ input }) => {
        await expect(mapAsync(input as never)).rejects.toThrow(TypeError);
    });
});

describe("mapAsync failure reporting when stopOnError is false", () => {
    it.each([
        {
            scenario: "one failure",
            failingItems: [1],
            message: "1 async operation failed.",
        },
        {
            scenario: "two failures",
            failingItems: [1, 2],
            message: "2 async operations failed.",
        },
    ])(
        "rejects with an AggregateError for $scenario",
        async ({ failingItems, message }) => {
            const rejection = await mapAsync({
                array: [0, 1, 2],
                stopOnError: false,
                mapper: async (item: number) => {
                    if (failingItems.includes(item))
                        throw new Error(`bad ${item}`);
                    return item;
                },
            }).catch((error: unknown) => error);

            expect(rejection).toBeInstanceOf(AggregateError);
            expect((rejection as AggregateError).message).toBe(message);
            expect((rejection as AggregateError).errors).toHaveLength(
                failingItems.length,
            );
        },
    );
});

describe("mapAsync when stopOnError is false and nothing fails", () => {
    it("resolves with every mapped value", async () => {
        await expect(
            mapAsync({
                array: [1, 2],
                stopOnError: false,
                mapper: async (item: number) => item * 2,
            }),
        ).resolves.toEqual([2, 4]);
    });

    it("visits the original length when the mapper shrinks the array", async () => {
        const values = [1, 2, 3];
        await expect(
            mapAsync({
                array: values,
                concurrency: 1,
                mapper: (item, index, array) => {
                    if (index === 0) (array as number[]).length = 0;
                    return item;
                },
            }),
        ).resolves.toEqual([1, undefined, undefined]);
    });

    it("does not visit items the mapper appends", async () => {
        const values = [1, 2];
        await expect(
            mapAsync({
                array: values,
                concurrency: 1,
                mapper: (item, index, array) => {
                    if (index === 0) (array as number[]).push(10);
                    return item * 2;
                },
            }),
        ).resolves.toEqual([2, 4]);
    });

    it("rejects a signal that is not an AbortSignal with the shared TypeError", async () => {
        await expect(
            mapAsync({
                array: [1],
                mapper: (item) => item,
                signal: {} as never,
            }),
        ).rejects.toThrow(
            'mapAsync: expected "signal" to be an AbortSignal, but received an object.',
        );
    });

    it("rejects a signal without removeEventListener instead of hanging", async () => {
        await expect(
            mapAsync({
                array: [1, 2],
                mapper: (value) => value,
                signal: { aborted: false, addEventListener() {} } as never,
            }),
        ).rejects.toThrow(
            'mapAsync: expected "signal" to be an AbortSignal, but received an object.',
        );
    });

    it("asks for the arguments object when given a bare array", async () => {
        await expect(mapAsync([1] as never)).rejects.toThrow(
            new TypeError(
                'mapAsync: expected "arguments" to be an arguments object such as { array, mapper }, not a bare array, but received an array of length 1.',
            ),
        );
    });
});
