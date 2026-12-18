import { describe, expect, it } from "vitest";
import { mapAsyncSettled } from "./map-async-settled.js";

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

describe("mapAsyncSettled", () => {
    it("returns a fulfilled or rejected entry per item, in input order", async () => {
        const failure = new Error("two");

        expect(
            await mapAsyncSettled({
                array: [1, 2, 3],
                mapper: async (item) => {
                    if (item === 2) throw failure;

                    return item * 10;
                },
            }),
        ).toEqual([
            { status: "fulfilled", value: 10 },
            { status: "rejected", reason: failure },
            { status: "fulfilled", value: 30 },
        ]);
    });

    it("captures a synchronous throw", async () => {
        const failure = new Error("sync");

        expect(
            await mapAsyncSettled({
                array: [1],
                mapper: () => {
                    throw failure;
                },
            }),
        ).toEqual([{ status: "rejected", reason: failure }]);
    });

    it("passes the item, its index and the array", async () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        await mapAsyncSettled({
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
        expect(
            await mapAsyncSettled({ array: [], mapper: (item) => item }),
        ).toEqual([]);
    });

    it("keeps input order when later items finish first", async () => {
        const gates = [deferred<string>(), deferred<string>()];
        const result = mapAsyncSettled({
            array: [0, 1],
            mapper: (index) => gates[index]!.promise,
        });

        gates[1]!.resolve("b");
        gates[0]!.reject("a");

        expect(await result).toEqual([
            { status: "rejected", reason: "a" },
            { status: "fulfilled", value: "b" },
        ]);
    });

    it("keeps running after a failure", async () => {
        const started: number[] = [];

        await mapAsyncSettled({
            array: [0, 1, 2],
            concurrency: 1,
            mapper: async (index) => {
                started.push(index);
                throw new Error("each");
            },
        });

        expect(started).toEqual([0, 1, 2]);
    });

    it("limits the calls in flight to concurrency", async () => {
        const gates = [0, 1, 2].map(() => deferred<number>());
        const started: number[] = [];
        let inFlight = 0;
        let mostInFlight = 0;
        const result = mapAsyncSettled({
            array: [0, 1, 2],
            concurrency: 1,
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
        expect(started).toEqual([0]);
        gates[0]!.resolve(0);
        await flush();
        expect(started).toEqual([0, 1]);
        gates[1]!.resolve(1);
        gates[2]!.resolve(2);
        await result;

        expect(mostInFlight).toBe(1);
    });

    it.each([0, -1, 1.5, Number.NaN])(
        "rejects with RangeError for concurrency %s",
        async (concurrency) => {
            await expect(
                mapAsyncSettled({
                    array: [1],
                    concurrency,
                    mapper: (item) => item,
                }),
            ).rejects.toBeInstanceOf(RangeError);
        },
    );

    it("rejects with the reason and starts nothing when already aborted", async () => {
        const reason = new Error("stop");
        const controller = new AbortController();
        controller.abort(reason);
        let called = false;

        await expect(
            mapAsyncSettled({
                array: [1],
                signal: controller.signal,
                mapper: () => {
                    called = true;
                },
            }),
        ).rejects.toBe(reason);
        expect(called).toBe(false);
    });

    it("rejects on abort and starts no queued item", async () => {
        const reason = new Error("stop");
        const controller = new AbortController();
        const gate = deferred<number>();
        const started: number[] = [];
        const result = mapAsyncSettled({
            array: [0, 1],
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

    it("does not mutate the input", async () => {
        const array = [1, 2];

        await mapAsyncSettled({ array, mapper: (item) => item });

        expect(array).toEqual([1, 2]);
    });
});
