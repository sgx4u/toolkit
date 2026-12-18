import { describe, expect, it } from "vitest";
import { mapAsync } from "./map-async.js";

type DeferredType<Value> = {
    promise: Promise<Value>;
    resolve: (value: Value) => void;
    reject: (reason: unknown) => void;
};

/** Creates a promise that the test settles by hand. */
function deferred<Value>(): DeferredType<Value> {
    let resolve!: (value: Value) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<Value>((resolvePromise, rejectPromise) => {
        resolve = resolvePromise;
        reject = rejectPromise;
    });

    return { promise, resolve, reject };
}

/** Lets pending promise callbacks run. */
async function flush(): Promise<void> {
    for (let turn = 0; turn < 10; turn += 1) await Promise.resolve();
}

describe("mapAsync", () => {
    it("maps every item, with sync and async mappers", async () => {
        expect(
            await mapAsync({ array: [1, 2, 3], mapper: (item) => item * 2 }),
        ).toEqual([2, 4, 6]);
        expect(
            await mapAsync({
                array: [1, 2, 3],
                mapper: async (item) => item + 1,
            }),
        ).toEqual([2, 3, 4]);
    });

    it("passes the item, its index and the array", async () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        await mapAsync({
            array,
            mapper: (item, index, source) => {
                calls.push([item, index, source]);
            },
        });

        expect(calls).toEqual([
            ["a", 0, array],
            ["b", 1, array],
        ]);
    });

    it("resolves to an empty array for an empty array", async () => {
        expect(await mapAsync({ array: [], mapper: (item) => item })).toEqual(
            [],
        );
    });

    it("keeps input order when later items finish first", async () => {
        const gates = [
            deferred<string>(),
            deferred<string>(),
            deferred<string>(),
        ];
        const result = mapAsync({
            array: [0, 1, 2],
            mapper: (index) => gates[index]!.promise,
        });

        gates[2]!.resolve("c");
        gates[0]!.resolve("a");
        gates[1]!.resolve("b");

        expect(await result).toEqual(["a", "b", "c"]);
    });

    it("starts every call at once by default", async () => {
        const started: number[] = [];
        const gate = deferred<void>();
        const result = mapAsync({
            array: [0, 1, 2, 3],
            mapper: async (item) => {
                started.push(item);
                await gate.promise;
            },
        });

        await flush();
        expect(started).toEqual([0, 1, 2, 3]);
        gate.resolve();
        await result;
    });

    it("limits the calls in flight to concurrency", async () => {
        const gates = [0, 1, 2, 3, 4].map(() => deferred<number>());
        const started: number[] = [];
        let inFlight = 0;
        let mostInFlight = 0;
        const result = mapAsync({
            array: [0, 1, 2, 3, 4],
            concurrency: 2,
            mapper: async (index) => {
                started.push(index);
                inFlight += 1;
                mostInFlight = Math.max(mostInFlight, inFlight);
                const value = await gates[index]!.promise;
                inFlight -= 1;

                return value;
            },
        });

        await flush();
        expect(started).toEqual([0, 1]);

        gates[1]!.resolve(10);
        await flush();
        expect(started).toEqual([0, 1, 2]);

        gates[0]!.resolve(0);
        gates[2]!.resolve(20);
        await flush();
        expect(started).toEqual([0, 1, 2, 3, 4]);

        gates[3]!.resolve(30);
        gates[4]!.resolve(40);

        expect(await result).toEqual([0, 10, 20, 30, 40]);
        expect(mostInFlight).toBe(2);
    });

    it("runs one call at a time, in input order, with concurrency 1", async () => {
        const order: number[] = [];

        await mapAsync({
            array: [0, 1, 2],
            concurrency: 1,
            mapper: async (item) => {
                order.push(item);
            },
        });

        expect(order).toEqual([0, 1, 2]);
    });

    it("accepts a concurrency above the length and Infinity", async () => {
        expect(
            await mapAsync({
                array: [1, 2],
                concurrency: 10,
                mapper: (i) => i,
            }),
        ).toEqual([1, 2]);
        expect(
            await mapAsync({
                array: [1, 2],
                concurrency: Number.POSITIVE_INFINITY,
                mapper: (i) => i,
            }),
        ).toEqual([1, 2]);
    });

    it.each([0, -1, 1.5, Number.NaN, Number.NEGATIVE_INFINITY])(
        "rejects with RangeError for concurrency %s",
        async (concurrency) => {
            await expect(
                mapAsync({ array: [1], concurrency, mapper: (item) => item }),
            ).rejects.toThrow(
                new RangeError(
                    `mapAsync: concurrency must be a positive integer, received ${concurrency}`,
                ),
            );
        },
    );

    it("rejects, and does not throw, when the mapper throws synchronously", async () => {
        const failure = new Error("sync");

        await expect(
            mapAsync({
                array: [1],
                mapper: () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);
    });

    describe("stopOnError", () => {
        it("rejects at the first failure while other calls are pending", async () => {
            const never = deferred<number>();
            const failure = new Error("first");
            const started: number[] = [];

            const result = mapAsync({
                array: [0, 1, 2],
                mapper: (index) => {
                    started.push(index);
                    if (index === 1) return Promise.reject(failure);

                    return never.promise;
                },
            });

            await expect(result).rejects.toBe(failure);
            expect(started).toEqual([0, 1, 2]);
        });

        it("starts no queued item after the failure", async () => {
            const failure = new Error("first");
            const started: number[] = [];

            await expect(
                mapAsync({
                    array: [0, 1, 2],
                    concurrency: 1,
                    mapper: async (index) => {
                        started.push(index);
                        throw failure;
                    },
                }),
            ).rejects.toBe(failure);

            expect(started).toEqual([0]);
        });

        it("rejects with an AggregateError in input order when false", async () => {
            const gates = [0, 1, 2, 3].map(() => deferred<number>());
            const errors = [new Error("one"), new Error("three")];
            const result = mapAsync({
                array: [0, 1, 2, 3],
                stopOnError: false,
                mapper: (index) => gates[index]!.promise,
            });
            const assertion = expect(result).rejects.toMatchObject({
                name: "AggregateError",
                errors,
            });

            gates[3]!.reject(errors[1]);
            gates[2]!.resolve(2);
            gates[0]!.resolve(0);
            await flush();
            gates[1]!.reject(errors[0]);

            await assertion;
        });

        it("keeps running every item when false", async () => {
            const started: number[] = [];

            await expect(
                mapAsync({
                    array: [0, 1, 2],
                    concurrency: 1,
                    stopOnError: false,
                    mapper: async (index) => {
                        started.push(index);
                        if (index === 0) throw new Error("zero");
                    },
                }),
            ).rejects.toBeInstanceOf(AggregateError);

            expect(started).toEqual([0, 1, 2]);
        });
    });

    describe("signal", () => {
        it("rejects with the reason and starts nothing when already aborted", async () => {
            const reason = new Error("stop");
            const controller = new AbortController();
            controller.abort(reason);
            let called = false;

            await expect(
                mapAsync({
                    array: [1],
                    signal: controller.signal,
                    mapper: () => {
                        called = true;
                    },
                }),
            ).rejects.toBe(reason);
            expect(called).toBe(false);
        });

        it("rejects at once on abort and starts no queued item", async () => {
            const reason = new Error("stop");
            const controller = new AbortController();
            const gate = deferred<number>();
            const started: number[] = [];
            const result = mapAsync({
                array: [0, 1, 2],
                concurrency: 1,
                signal: controller.signal,
                mapper: (index) => {
                    started.push(index);

                    return gate.promise;
                },
            });

            await flush();
            controller.abort(reason);
            await expect(result).rejects.toBe(reason);

            gate.resolve(1);
            await flush();
            expect(started).toEqual([0]);
        });

        it("resolves normally when the signal never aborts", async () => {
            const controller = new AbortController();

            expect(
                await mapAsync({
                    array: [1, 2],
                    signal: controller.signal,
                    mapper: (item) => item,
                }),
            ).toEqual([1, 2]);
        });

        it("keeps the abort when it comes after a stopOnError failure", async () => {
            const failure = new Error("first");
            const controller = new AbortController();
            const result = mapAsync({
                array: [0],
                signal: controller.signal,
                mapper: () => Promise.reject(failure),
            });

            await expect(result).rejects.toBe(failure);
            controller.abort(new Error("late"));
        });
    });

    it("does not mutate the input", async () => {
        const array = [1, 2];

        await mapAsync({ array, mapper: (item) => item });

        expect(array).toEqual([1, 2]);
    });
});
