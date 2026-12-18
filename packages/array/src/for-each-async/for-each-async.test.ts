import { describe, expect, it } from "vitest";
import { forEachAsync } from "./for-each-async.js";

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

describe("forEachAsync", () => {
    it("visits every item with its index and resolves to undefined", async () => {
        const seen: [number, number][] = [];

        const result = await forEachAsync({
            array: [5, 6, 7],
            visitor: async (item, index) => {
                seen.push([item, index]);
            },
        });

        expect(result).toBeUndefined();
        expect(seen).toEqual([
            [5, 0],
            [6, 1],
            [7, 2],
        ]);
    });

    it("waits for every visit to finish", async () => {
        const gates = [deferred<void>(), deferred<void>()];
        let done = false;
        const result = forEachAsync({
            array: [0, 1],
            visitor: (_item, index) => gates[index]!.promise,
        }).then(() => {
            done = true;
        });

        gates[1]!.resolve();
        await flush();
        expect(done).toBe(false);

        gates[0]!.resolve();
        await result;
        expect(done).toBe(true);
    });

    it("limits the calls in flight to concurrency", async () => {
        const gates = [0, 1, 2, 3].map(() => deferred<void>());
        const started: number[] = [];
        let inFlight = 0;
        let mostInFlight = 0;
        const result = forEachAsync({
            array: [0, 1, 2, 3],
            concurrency: 2,
            visitor: async (_item, index) => {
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

        gates[1]!.resolve(undefined);
        await flush();
        expect(started).toEqual([0, 1, 2]);

        gates[0]!.resolve(undefined);
        gates[2]!.resolve(undefined);
        await flush();
        expect(started).toEqual([0, 1, 2, 3]);

        gates[3]!.resolve(undefined);
        await result;

        expect(mostInFlight).toBe(2);
    });

    it("starts every call at once by default", async () => {
        const started: number[] = [];
        const gate = deferred<void>();
        const result = forEachAsync({
            array: [0, 1, 2],
            visitor: async (_item, index) => {
                started.push(index);

                return gate.promise;
            },
        });

        await flush();
        expect(started).toEqual([0, 1, 2]);
        gate.resolve(undefined);
        await result;
    });

    it("passes the item, its index and the array", async () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        await forEachAsync({
            array,
            visitor: (item, index, source) => {
                calls.push([item, index, source]);

                return undefined;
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
            await forEachAsync({
                array: [],
                visitor: () => {
                    called = true;

                    return undefined;
                },
            }),
        ).toEqual(undefined);
        expect(called).toBe(false);
    });

    it.each([0, -1, 1.5, Number.NaN])(
        "rejects with RangeError for concurrency %s",
        async (concurrency) => {
            await expect(
                forEachAsync({
                    array: [1],
                    concurrency,
                    visitor: () => undefined,
                }),
            ).rejects.toThrow(
                new RangeError(
                    `forEachAsync: concurrency must be a positive integer, received ${concurrency}`,
                ),
            );
        },
    );

    it("accepts Infinity and a concurrency above the length", async () => {
        for (const concurrency of [Number.POSITIVE_INFINITY, 10]) {
            await forEachAsync({
                array: [1],
                concurrency,
                visitor: () => undefined,
            });
        }
    });

    it("rejects, and does not throw, when the callback throws synchronously", async () => {
        const failure = new Error("sync");

        await expect(
            forEachAsync({
                array: [1],
                visitor: () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);
    });

    describe("stopOnError", () => {
        it("rejects at the first failure while other calls are pending", async () => {
            const never = deferred<void>();
            const failure = new Error("first");
            const result = forEachAsync({
                array: [0, 1, 2],
                visitor: (_item, index) =>
                    index === 1 ? Promise.reject(failure) : never.promise,
            });

            await expect(result).rejects.toBe(failure);
        });

        it("starts no queued item after the failure", async () => {
            const failure = new Error("first");
            const started: number[] = [];

            await expect(
                forEachAsync({
                    array: [0, 1, 2],
                    concurrency: 1,
                    visitor: async (_item, index) => {
                        started.push(index);
                        throw failure;
                    },
                }),
            ).rejects.toBe(failure);

            expect(started).toEqual([0]);
        });

        it("rejects with an AggregateError in input order when false", async () => {
            const gates = [0, 1, 2, 3].map(() => deferred<void>());
            const errors = [new Error("one"), new Error("three")];
            const result = forEachAsync({
                array: [0, 1, 2, 3],
                stopOnError: false,
                visitor: (_item, index) => gates[index]!.promise,
            });
            const assertion = expect(result).rejects.toMatchObject({
                name: "AggregateError",
                errors,
            });

            gates[3]!.reject(errors[1]);
            gates[2]!.resolve(undefined);
            gates[0]!.resolve(undefined);
            await flush();
            gates[1]!.reject(errors[0]);

            await assertion;
        });

        it("keeps running every item when false", async () => {
            const started: number[] = [];

            await expect(
                forEachAsync({
                    array: [0, 1, 2],
                    concurrency: 1,
                    stopOnError: false,
                    visitor: async (_item, index) => {
                        started.push(index);
                        if (index === 0) throw new Error("zero");

                        return undefined;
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
                forEachAsync({
                    array: [1],
                    signal: controller.signal,
                    visitor: () => {
                        called = true;

                        return undefined;
                    },
                }),
            ).rejects.toBe(reason);
            expect(called).toBe(false);
        });

        it("rejects at once on abort and starts no queued item", async () => {
            const reason = new Error("stop");
            const controller = new AbortController();
            const gate = deferred<void>();
            const started: number[] = [];
            const result = forEachAsync({
                array: [0, 1, 2],
                concurrency: 1,
                signal: controller.signal,
                visitor: (_item, index) => {
                    started.push(index);

                    return gate.promise;
                },
            });

            await flush();
            controller.abort(reason);
            await expect(result).rejects.toBe(reason);

            gate.resolve(undefined);
            await flush();
            expect(started).toEqual([0]);
        });

        it("resolves normally when the signal never aborts", async () => {
            const controller = new AbortController();

            await forEachAsync({
                array: [1, 2],
                signal: controller.signal,
                visitor: () => undefined,
            });
        });
    });
});
