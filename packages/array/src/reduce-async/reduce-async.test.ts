import { describe, expect, it } from "vitest";
import { reduceAsync } from "./reduce-async.js";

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

describe("reduceAsync", () => {
    it("reduces left to right with sync and async reducers", async () => {
        expect(
            await reduceAsync({
                array: ["a", "b", "c"],
                initialValue: "",
                reducer: async (text, item) => text + item,
            }),
        ).toBe("abc");
        expect(
            await reduceAsync({
                array: [1, 2, 3],
                initialValue: 10,
                reducer: (sum, item) => sum + item,
            }),
        ).toBe(16);
    });

    it("passes the accumulator, item, index and array", async () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        await reduceAsync({
            array,
            initialValue: 0,
            reducer: (accumulator, item, index, source) => {
                calls.push([accumulator, item, index, source]);

                return accumulator + 1;
            },
        });

        expect(calls).toEqual([
            [0, "a", 0, array],
            [1, "b", 1, array],
        ]);
    });

    it("resolves to the initial value for an empty array", async () => {
        const initialValue = { total: 0 };

        expect(
            await reduceAsync({
                array: [],
                initialValue,
                reducer: () => ({ total: 1 }),
            }),
        ).toBe(initialValue);
    });

    it("runs one step at a time, each after the previous finishes", async () => {
        const gates = [0, 1, 2].map(() => deferred<number>());
        const started: number[] = [];
        const result = reduceAsync({
            array: [0, 1, 2],
            initialValue: 0,
            reducer: (_sum, _item, index) => {
                started.push(index);

                return gates[index]!.promise;
            },
        });

        await flush();
        expect(started).toEqual([0]);

        gates[0]!.resolve(1);
        await flush();
        expect(started).toEqual([0, 1]);

        gates[1]!.resolve(2);
        await flush();
        gates[2]!.resolve(3);

        expect(await result).toBe(3);
    });

    it("rejects at the failing step and runs no later step", async () => {
        const failure = new Error("step");
        const started: number[] = [];

        await expect(
            reduceAsync({
                array: [0, 1, 2],
                initialValue: 0,
                reducer: async (sum, _item, index) => {
                    started.push(index);
                    if (index === 1) throw failure;

                    return sum;
                },
            }),
        ).rejects.toBe(failure);
        expect(started).toEqual([0, 1]);
    });

    it("rejects, and does not throw, when the reducer throws synchronously", async () => {
        const failure = new Error("sync");

        await expect(
            reduceAsync({
                array: [1],
                initialValue: 0,
                reducer: () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);
    });

    it("does not mutate the input", async () => {
        const array = [1, 2];

        const result = await reduceAsync({
            array,
            initialValue: 0,
            reducer: (sum, item) => sum + item,
        });

        expect(result).toBe(3);
        expect(array).toEqual([1, 2]);
    });

    describe("signal", () => {
        it("rejects with the reason and runs no step when already aborted", async () => {
            const reason = new Error("stop");
            const controller = new AbortController();
            controller.abort(reason);
            let called = false;

            await expect(
                reduceAsync({
                    array: [1],
                    initialValue: 0,
                    signal: controller.signal,
                    reducer: () => {
                        called = true;

                        return 1;
                    },
                }),
            ).rejects.toBe(reason);
            expect(called).toBe(false);
        });

        it("rejects at once on abort, even while a step is pending", async () => {
            const reason = new Error("stop");
            const controller = new AbortController();
            const gate = deferred<number>();
            const started: number[] = [];
            const result = reduceAsync({
                array: [0, 1, 2],
                initialValue: 0,
                signal: controller.signal,
                reducer: (_sum, _item, index) => {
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

        it("starts no step after an abort raised inside a step", async () => {
            const reason = new Error("stop");
            const controller = new AbortController();
            const started: number[] = [];

            await expect(
                reduceAsync({
                    array: [0, 1],
                    initialValue: 0,
                    signal: controller.signal,
                    reducer: (sum, _item, index) => {
                        started.push(index);
                        controller.abort(reason);

                        return sum;
                    },
                }),
            ).rejects.toBe(reason);
            await flush();
            expect(started).toEqual([0]);
        });

        it("resolves normally when the signal never aborts", async () => {
            const controller = new AbortController();

            expect(
                await reduceAsync({
                    array: [1, 2],
                    initialValue: 0,
                    signal: controller.signal,
                    reducer: (sum, item) => sum + item,
                }),
            ).toBe(3);
        });
    });
});
