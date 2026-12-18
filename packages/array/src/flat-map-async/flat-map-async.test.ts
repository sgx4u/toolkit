import { describe, expect, it } from "vitest";
import { flatMapAsync } from "./flat-map-async.js";

type DeferredType<Value> = {
    promise: Promise<Value>;
    resolve: (value: Value) => void;
    reject: (reason: unknown) => void;
};

/** Creates a promise with its resolve and reject functions exposed. */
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

describe("flatMapAsync", () => {
    it("flattens array results one level", async () => {
        expect(
            await flatMapAsync({
                array: [1, 2, 3],
                mapper: async (item) => [item, item * 10],
            }),
        ).toEqual([1, 10, 2, 20, 3, 30]);
    });

    it("treats a non-array result as one item and does not flatten deeper", async () => {
        expect(
            await flatMapAsync<number, unknown>({
                array: [1, 2, 3],
                mapper: (item) => (item === 2 ? [[2]] : item),
            }),
        ).toEqual([1, [2], 3]);
    });

    it("drops an empty array result", async () => {
        expect(
            await flatMapAsync({
                array: [1, 2],
                mapper: (item) => (item === 1 ? [] : [item]),
            }),
        ).toEqual([2]);
    });

    it("keeps input order when later items finish first", async () => {
        const gates = [deferred<number[]>(), deferred<number[]>()];
        const result = flatMapAsync({
            array: [0, 1],
            mapper: (index) => gates[index]!.promise,
        });

        gates[1]!.resolve([3, 4]);
        gates[0]!.resolve([1, 2]);

        expect(await result).toEqual([1, 2, 3, 4]);
    });

    it("limits the calls in flight to concurrency", async () => {
        const gates = [0, 1, 2, 3].map(() => deferred<number[]>());
        const started: number[] = [];
        let inFlight = 0;
        let mostInFlight = 0;
        const result = flatMapAsync({
            array: [0, 1, 2, 3],
            concurrency: 2,
            mapper: async (_item, index) => {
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

        gates[1]!.resolve([1]);
        await flush();
        expect(started).toEqual([0, 1, 2]);

        gates[0]!.resolve([1]);
        gates[2]!.resolve([1]);
        await flush();
        expect(started).toEqual([0, 1, 2, 3]);

        gates[3]!.resolve([1]);
        await result;

        expect(mostInFlight).toBe(2);
    });

    it("starts every call at once by default", async () => {
        const started: number[] = [];
        const gate = deferred<number[]>();
        const result = flatMapAsync({
            array: [0, 1, 2],
            mapper: async (_item, index) => {
                started.push(index);

                return gate.promise;
            },
        });

        await flush();
        expect(started).toEqual([0, 1, 2]);
        gate.resolve([1]);
        await result;
    });

    it("passes the item, its index and the array", async () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        await flatMapAsync({
            array,
            mapper: (item, index, source) => {
                calls.push([item, index, source]);

                return [1];
            },
        });

        expect(calls).toEqual([
            ["a", 0, array],
            ["b", 1, array],
        ]);
    });

    it("resolves for an empty array without calling back", async () => {
        let called = false;

        expect(
            await flatMapAsync({
                array: [],
                mapper: () => {
                    called = true;

                    return [1];
                },
            }),
        ).toEqual([]);
        expect(called).toBe(false);
    });

    it.each([0, -1, 1.5, Number.NaN])(
        "rejects with RangeError for concurrency %s",
        async (concurrency) => {
            await expect(
                flatMapAsync({
                    array: [1],
                    concurrency,
                    mapper: () => [1],
                }),
            ).rejects.toThrow(
                new RangeError(
                    `flatMapAsync: concurrency must be a positive integer, received ${concurrency}`,
                ),
            );
        },
    );

    it("accepts Infinity and a concurrency above the length", async () => {
        for (const concurrency of [Number.POSITIVE_INFINITY, 10]) {
            await flatMapAsync({ array: [1], concurrency, mapper: () => [1] });
        }
    });

    it("rejects, and does not throw, when the callback throws synchronously", async () => {
        const failure = new Error("sync");

        await expect(
            flatMapAsync({
                array: [1],
                mapper: () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);
    });

    describe("stopOnError", () => {
        it("rejects at the first failure while other calls are pending", async () => {
            const never = deferred<number[]>();
            const failure = new Error("first");
            const result = flatMapAsync({
                array: [0, 1, 2],
                mapper: (_item, index) =>
                    index === 1 ? Promise.reject(failure) : never.promise,
            });

            await expect(result).rejects.toBe(failure);
        });

        it("starts no queued item after the failure", async () => {
            const failure = new Error("first");
            const started: number[] = [];

            await expect(
                flatMapAsync({
                    array: [0, 1, 2],
                    concurrency: 1,
                    mapper: async (_item, index) => {
                        started.push(index);
                        throw failure;
                    },
                }),
            ).rejects.toBe(failure);

            expect(started).toEqual([0]);
        });

        it("rejects with an AggregateError in input order when false", async () => {
            const gates = [0, 1, 2, 3].map(() => deferred<number[]>());
            const errors = [new Error("one"), new Error("three")];
            const result = flatMapAsync({
                array: [0, 1, 2, 3],
                stopOnError: false,
                mapper: (_item, index) => gates[index]!.promise,
            });
            const assertion = expect(result).rejects.toMatchObject({
                name: "AggregateError",
                errors,
            });

            gates[3]!.reject(errors[1]);
            gates[2]!.resolve([1]);
            gates[0]!.resolve([1]);
            await flush();
            gates[1]!.reject(errors[0]);

            await assertion;
        });

        it("keeps running every item when false", async () => {
            const started: number[] = [];

            await expect(
                flatMapAsync({
                    array: [0, 1, 2],
                    concurrency: 1,
                    stopOnError: false,
                    mapper: async (_item, index) => {
                        started.push(index);
                        if (index === 0) throw new Error("zero");

                        return [1];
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
                flatMapAsync({
                    array: [1],
                    signal: controller.signal,
                    mapper: () => {
                        called = true;

                        return [1];
                    },
                }),
            ).rejects.toBe(reason);
            expect(called).toBe(false);
        });

        it("rejects at once on abort and starts no queued item", async () => {
            const reason = new Error("stop");
            const controller = new AbortController();
            const gate = deferred<number[]>();
            const started: number[] = [];
            const result = flatMapAsync({
                array: [0, 1, 2],
                concurrency: 1,
                signal: controller.signal,
                mapper: (_item, index) => {
                    started.push(index);

                    return gate.promise;
                },
            });

            await flush();
            controller.abort(reason);
            await expect(result).rejects.toBe(reason);

            gate.resolve([1]);
            await flush();
            expect(started).toEqual([0]);
        });

        it("resolves normally when the signal never aborts", async () => {
            const controller = new AbortController();

            await flatMapAsync({
                array: [1, 2],
                signal: controller.signal,
                mapper: () => [1],
            });
        });
    });
});
