import { describe, expect, it } from "vitest";
import { findAsync } from "./find-async.js";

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

/** Runs `run` and returns every unhandled rejection seen during it. */
async function captureUnhandled(run: () => Promise<void>): Promise<unknown[]> {
    const seen: unknown[] = [];
    const listener = (reason: unknown): void => {
        seen.push(reason);
    };
    process.on("unhandledRejection", listener);
    try {
        await run();
        await new Promise((resolve) => setTimeout(resolve, 5));
    } finally {
        process.off("unhandledRejection", listener);
    }

    return seen;
}

describe("findAsync", () => {
    it("returns the first match in input order", async () => {
        expect(
            await findAsync({
                array: [1, 2, 3, 4],
                predicate: async (item) => item > 1,
            }),
        ).toBe(2);
    });

    it("returns the earliest match even when a later one finishes first", async () => {
        const gates = [deferred<boolean>(), deferred<boolean>()];
        const result = findAsync({
            array: ["early", "late"],
            predicate: (_item, index) => gates[index]!.promise,
        });

        gates[1]!.resolve(true);
        gates[0]!.resolve(true);

        expect(await result).toBe("early");
    });

    it("returns undefined when nothing matches", async () => {
        expect(
            await findAsync({ array: [1, 2], predicate: () => false }),
        ).toBeUndefined();
    });

    it("finds an item that is itself undefined or falsy", async () => {
        expect(
            await findAsync({
                array: [1, 0, 2],
                predicate: (item) => item === 0,
            }),
        ).toBe(0);
    });

    it("starts no queued item after a match", async () => {
        const started: number[] = [];

        const result = await findAsync({
            array: ["a", "b", "c", "d", "e"],
            concurrency: 1,
            predicate: async (_item, index) => {
                started.push(index);

                return index === 1;
            },
        });

        expect(result).toBe("b");
        expect(started).toEqual([0, 1]);
    });

    it("lets calls in flight finish but starts nothing more", async () => {
        const gates = [0, 1, 2, 3].map(() => deferred<boolean>());
        const started: number[] = [];
        const result = findAsync({
            array: ["a", "b", "c", "d"],
            concurrency: 2,
            predicate: (_item, index) => {
                started.push(index);

                return gates[index]!.promise;
            },
        });

        await flush();
        gates[1]!.resolve(true);
        await flush();
        expect(started).toEqual([0, 1]);

        gates[0]!.resolve(false);

        expect(await result).toBe("b");
        expect(started).toEqual([0, 1]);
    });

    it("returns the lower-index match when a later item matches first", async () => {
        const gates = [0, 1, 2].map(() => deferred<boolean>());
        const result = findAsync({
            array: ["a", "b", "c"],
            concurrency: 3,
            predicate: (_item, index) => gates[index]!.promise,
        });

        gates[2]!.resolve(true);
        await flush();
        gates[1]!.resolve(false);
        await flush();
        gates[0]!.resolve(true);

        expect(await result).toBe("a");
    });

    it("waits for earlier calls in flight before it returns", async () => {
        const gates = [0, 1].map(() => deferred<boolean>());
        let settled = false;
        const result = findAsync({
            array: ["a", "b"],
            predicate: (_item, index) => gates[index]!.promise,
        }).then((value) => {
            settled = true;

            return value;
        });

        gates[1]!.resolve(true);
        await flush();
        expect(settled).toBe(false);

        gates[0]!.resolve(false);

        expect(await result).toBe("b");
    });

    it("rejects with a lower-index failure that settles before the call resolves", async () => {
        const gates = [deferred<boolean>(), deferred<boolean>()];
        const failure = new Error("late");
        const result = findAsync({
            array: ["a", "b"],
            predicate: (_item, index) => gates[index]!.promise,
        });
        const assertion = expect(result).rejects.toBe(failure);

        gates[1]!.resolve(true);
        await flush();
        gates[0]!.reject(failure);

        await assertion;
    });

    it("rejects with an AggregateError for a lower-index failure after a match when stopOnError is false", async () => {
        const gates = [deferred<boolean>(), deferred<boolean>()];
        const result = findAsync({
            array: ["a", "b"],
            stopOnError: false,
            predicate: (_item, index) => gates[index]!.promise,
        });
        const assertion = expect(result).rejects.toBeInstanceOf(AggregateError);

        gates[1]!.resolve(true);
        gates[0]!.reject(new Error("late"));

        await assertion;
    });

    it("resolves with item 0 while a higher-index call never settles", async () => {
        const never = deferred<boolean>();

        expect(
            await findAsync({
                array: ["a", "b", "c"],
                predicate: (_item, index) =>
                    index === 0 ? Promise.resolve(true) : never.promise,
            }),
        ).toBe("a");
    });

    it("resolves once the lower indexes settle, without waiting for a higher index", async () => {
        const gates = [0, 1, 2].map(() => deferred<boolean>());
        const result = findAsync({
            array: ["a", "b", "c"],
            predicate: (_item, index) => gates[index]!.promise,
        });

        gates[1]!.resolve(true);
        await flush();
        gates[0]!.resolve(false);

        expect(await result).toBe("b");
    });

    it("returns item 0 when it matches after index 1 matched", async () => {
        const gates = [0, 1, 2].map(() => deferred<boolean>());
        const result = findAsync({
            array: ["a", "b", "c"],
            predicate: (_item, index) => gates[index]!.promise,
        });

        gates[1]!.resolve(true);
        await flush();
        gates[0]!.resolve(true);

        expect(await result).toBe("a");
    });

    it("leaves no unhandled rejection for a higher-index call that fails after the call resolved", async () => {
        const gates = [deferred<boolean>(), deferred<boolean>()];

        const unhandled = await captureUnhandled(async () => {
            const result = findAsync({
                array: ["a", "b"],
                predicate: (_item, index) => gates[index]!.promise,
            });
            gates[0]!.resolve(true);

            expect(await result).toBe("a");
            gates[1]!.reject(new Error("late"));
        });

        expect(unhandled).toEqual([]);
    });

    it("ignores a higher-index failure that settles before the match when stopOnError is false", async () => {
        const gates = [0, 1].map(() => deferred<boolean>());
        const result = findAsync({
            array: ["a", "b"],
            stopOnError: false,
            predicate: (_item, index) => gates[index]!.promise,
        });

        gates[1]!.reject(new Error("higher"));
        await flush();
        gates[0]!.resolve(true);

        expect(await result).toBe("a");
    });

    it("has no effect when the signal aborts after the call resolved", async () => {
        const controller = new AbortController();
        const never = deferred<boolean>();
        const result = await findAsync({
            array: ["a", "b"],
            signal: controller.signal,
            predicate: (_item, index) =>
                index === 0 ? Promise.resolve(true) : never.promise,
        });

        controller.abort(new Error("stop"));
        await flush();

        expect(result).toBe("a");
    });

    it("rejects with a failure that settled before the match when stopOnError is false", async () => {
        const gates = [deferred<boolean>(), deferred<boolean>()];
        const result = findAsync({
            array: ["a", "b"],
            stopOnError: false,
            predicate: (_item, index) => gates[index]!.promise,
        });
        const assertion = expect(result).rejects.toBeInstanceOf(AggregateError);

        gates[0]!.reject(new Error("early"));
        await flush();
        gates[1]!.resolve(true);

        await assertion;
    });

    it("limits the calls in flight to concurrency", async () => {
        const gates = [0, 1, 2, 3].map(() => deferred<boolean>());
        const started: number[] = [];
        let inFlight = 0;
        let mostInFlight = 0;
        const result = findAsync({
            array: [0, 1, 2, 3],
            concurrency: 2,
            predicate: async (_item, index) => {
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

        gates[1]!.resolve(false);
        await flush();
        expect(started).toEqual([0, 1, 2]);

        gates[0]!.resolve(false);
        gates[2]!.resolve(false);
        await flush();
        expect(started).toEqual([0, 1, 2, 3]);

        gates[3]!.resolve(true);
        await result;

        expect(mostInFlight).toBe(2);
    });

    it("starts every call at once by default", async () => {
        const started: number[] = [];
        const gate = deferred<boolean>();
        const result = findAsync({
            array: [0, 1, 2],
            predicate: async (_item, index) => {
                started.push(index);

                return gate.promise;
            },
        });

        await flush();
        expect(started).toEqual([0, 1, 2]);
        gate.resolve(true);
        await result;
    });

    it("passes the item, its index and the array", async () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        await findAsync({
            array,
            predicate: (item, index, source) => {
                calls.push([item, index, source]);

                return true;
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
            await findAsync({
                array: [],
                predicate: () => {
                    called = true;

                    return true;
                },
            }),
        ).toEqual(undefined);
        expect(called).toBe(false);
    });

    it.each([0, -1, 1.5, Number.NaN])(
        "rejects with RangeError for concurrency %s",
        async (concurrency) => {
            await expect(
                findAsync({
                    array: [1],
                    concurrency,
                    predicate: () => true,
                }),
            ).rejects.toThrow(
                new RangeError(
                    `findAsync: concurrency must be a positive integer, received ${concurrency}`,
                ),
            );
        },
    );

    it("accepts Infinity and a concurrency above the length", async () => {
        for (const concurrency of [Number.POSITIVE_INFINITY, 10]) {
            await findAsync({ array: [1], concurrency, predicate: () => true });
        }
    });

    it("rejects, and does not throw, when the callback throws synchronously", async () => {
        const failure = new Error("sync");

        await expect(
            findAsync({
                array: [1],
                predicate: () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);
    });

    describe("stopOnError", () => {
        it("rejects at the first failure while other calls are pending", async () => {
            const never = deferred<boolean>();
            const failure = new Error("first");
            const result = findAsync({
                array: [0, 1, 2],
                predicate: (_item, index) =>
                    index === 1 ? Promise.reject(failure) : never.promise,
            });

            await expect(result).rejects.toBe(failure);
        });

        it("starts no queued item after the failure", async () => {
            const failure = new Error("first");
            const started: number[] = [];

            await expect(
                findAsync({
                    array: [0, 1, 2],
                    concurrency: 1,
                    predicate: async (_item, index) => {
                        started.push(index);
                        throw failure;
                    },
                }),
            ).rejects.toBe(failure);

            expect(started).toEqual([0]);
        });

        it("rejects with an AggregateError in input order when false", async () => {
            const gates = [0, 1, 2, 3].map(() => deferred<boolean>());
            const errors = [new Error("one"), new Error("three")];
            const result = findAsync({
                array: [0, 1, 2, 3],
                stopOnError: false,
                predicate: (_item, index) => gates[index]!.promise,
            });
            const assertion = expect(result).rejects.toMatchObject({
                name: "AggregateError",
                errors,
            });

            gates[3]!.reject(errors[1]);
            gates[2]!.resolve(false);
            gates[0]!.resolve(false);
            await flush();
            gates[1]!.reject(errors[0]);

            await assertion;
        });

        it("keeps running every item when false", async () => {
            const started: number[] = [];

            await expect(
                findAsync({
                    array: [0, 1, 2],
                    concurrency: 1,
                    stopOnError: false,
                    predicate: async (_item, index) => {
                        started.push(index);
                        if (index === 0) throw new Error("zero");

                        return false;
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
                findAsync({
                    array: [1],
                    signal: controller.signal,
                    predicate: () => {
                        called = true;

                        return true;
                    },
                }),
            ).rejects.toBe(reason);
            expect(called).toBe(false);
        });

        it("rejects at once on abort and starts no queued item", async () => {
            const reason = new Error("stop");
            const controller = new AbortController();
            const gate = deferred<boolean>();
            const started: number[] = [];
            const result = findAsync({
                array: [0, 1, 2],
                concurrency: 1,
                signal: controller.signal,
                predicate: (_item, index) => {
                    started.push(index);

                    return gate.promise;
                },
            });

            await flush();
            controller.abort(reason);
            await expect(result).rejects.toBe(reason);

            gate.resolve(true);
            await flush();
            expect(started).toEqual([0]);
        });

        it("resolves normally when the signal never aborts", async () => {
            const controller = new AbortController();

            await findAsync({
                array: [1, 2],
                signal: controller.signal,
                predicate: () => true,
            });
        });
    });
});
