import type { MapAsyncSettledArgumentsType } from "./map-async-settled.type.js";
import { runPool } from "../utils/async-pool.util.js";

/**
 * Maps every item and returns a settled entry for each one, in input order.
 *
 * A mapper failure becomes `{ status: "rejected", reason }` and never rejects
 * the call, and every item runs. A fulfilled entry is
 * `{ status: "fulfilled", value }`. An empty array resolves to `[]`. A signal
 * that is already aborted, or aborts before every item settles, rejects the
 * call with `signal.reason`, and no queued item starts after the abort. The
 * input is not mutated.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws `signal.reason` When the signal aborts. The promise rejects with it.
 * @example
 * await mapAsyncSettled({ array: [1], mapper: async (item) => item }) // [{ status: "fulfilled", value: 1 }]
 * await mapAsyncSettled({
 *     array: [1, 2],
 *     mapper: async (item) => {
 *         if (item === 2) throw new Error("nope");
 *         return item;
 *     },
 * }) // [{ status: "fulfilled", value: 1 }, { status: "rejected", reason: Error("nope") }]
 * @see {@link mapAsync} Returns the values and rejects on failure.
 */
export async function mapAsyncSettled<Item, Result>({
    array,
    mapper,
    concurrency,
    signal,
}: MapAsyncSettledArgumentsType<Item, Result>): Promise<
    PromiseSettledResult<Result>[]
> {
    return runPool({
        functionName: "mapAsyncSettled",
        array,
        worker: mapper,
        concurrency,
        signal,
        stopOnError: false,
    });
}
