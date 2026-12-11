import { describe, expect, it } from "vitest";
import * as asyncHelpers from "../async.js";
import { runInPool } from "./async-pool.util.js";

describe("runInPool", () => {
    it("rejects a signal that is already aborted and does not start work", async () => {
        const controller = new AbortController();
        const reason = new Error("stopped");
        controller.abort(reason);
        let started = 0;

        await expect(
            runInPool({
                items: [1, 2, 3],
                work: {
                    concurrency: 2,
                    signal: controller.signal,
                    stopOnError: true,
                },
                worker: () => {
                    started += 1;
                    return 1;
                },
            }),
        ).rejects.toBe(reason);
        expect(started).toBe(0);
    });

    it("rejects an empty run when the signal is already aborted", async () => {
        const controller = new AbortController();
        const reason = new Error("stopped");
        controller.abort(reason);

        await expect(
            runInPool({
                items: [],
                work: {
                    concurrency: 1,
                    signal: controller.signal,
                    stopOnError: true,
                },
                worker: () => 1,
            }),
        ).rejects.toBe(reason);
    });
});

describe("async helpers check options before the array", () => {
    const concurrentHelpers = [
        { name: "everyAsync", workerName: "predicate" },
        { name: "filterAsync", workerName: "predicate" },
        { name: "findAsync", workerName: "predicate" },
        { name: "someAsync", workerName: "predicate" },
        { name: "mapAsync", workerName: "mapper" },
        { name: "flatMapAsync", workerName: "mapper" },
        { name: "mapAsyncSettled", workerName: "mapper" },
        { name: "forEachAsync", workerName: "visitor" },
    ] as const;
    const call = (name: string, input: unknown): Promise<unknown> =>
        (
            asyncHelpers as unknown as Record<
                string,
                (input: unknown) => Promise<unknown>
            >
        )[name]!(input);
    const worker = async (): Promise<boolean> => true;

    it.each(concurrentHelpers)(
        "$name rejects a bad option when array is missing",
        async ({ name, workerName }) => {
            await expect(call(name, { [workerName]: 5 })).rejects.toThrow(
                `${name}: expected "${workerName}" to be a function, but received 5.`,
            );
            await expect(
                call(name, { [workerName]: worker, concurrency: 0 }),
            ).rejects.toThrow(
                new RangeError(
                    `${name}: expected "concurrency" to be a positive finite integer or Infinity, but received 0.`,
                ),
            );
            await expect(
                call(name, { [workerName]: worker, stopOnError: 1 }),
            ).rejects.toThrow(
                `${name}: expected "stopOnError" to be a boolean, but received 1.`,
            );
            await expect(
                call(name, { [workerName]: worker, signal: {} }),
            ).rejects.toThrow(`${name}: expected "signal"`);
        },
    );

    it("reduceAsync rejects a bad option when array is missing", async () => {
        const reducer = async (total: number): Promise<number> => total;
        await expect(
            call("reduceAsync", { reducer: 5, initialValue: 0 }),
        ).rejects.toThrow(
            'reduceAsync: expected "reducer" to be a function, but received 5.',
        );
        await expect(call("reduceAsync", { reducer })).rejects.toThrow(
            'reduceAsync: expected "initialValue"',
        );
        await expect(
            call("reduceAsync", { reducer, initialValue: 0, signal: {} }),
        ).rejects.toThrow('reduceAsync: expected "signal"');
    });

    it("rejects a missing array once the options are valid", async () => {
        await expect(call("mapAsync", { mapper: worker })).rejects.toThrow(
            'mapAsync: expected "array" to be an array, but received undefined.',
        );
        await expect(
            call("reduceAsync", { reducer: worker, initialValue: 0 }),
        ).rejects.toThrow(
            'reduceAsync: expected "array" to be an array, but received undefined.',
        );
    });
});
