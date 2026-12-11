import type { MapAsyncSettledArgumentsType } from "./map-async-settled.type.js";
import type { AsyncWorkOptionsType } from "../utils/async-pool.util.js";
import { prepareAsyncWork, runInPool } from "../utils/async-pool.util.js";

/**
 * Maps every item and returns a settled outcome for each one.
 *
 * A mapper failure becomes `{ status: "rejected", reason }`. It does not reject
 * the returned promise. The promise still rejects when the arguments are a bare
 * array, when `array` is not an array, when `mapper` is not a function, when
 * `concurrency` is unusable, when `stopOnError` is not a boolean, when `signal`
 * is not an `AbortSignal`, or when `signal` aborts before every item settles.
 * An abort rejects with `signal.reason`. Work already in flight is not
 * cancelled. Outcomes stay in input order.
 *
 * @throws {@link TypeError} When the arguments are a bare array instead of an object, `array` is not an array, `mapper` is not a function, `concurrency` is not a number, `stopOnError` is not a boolean, or `signal` is present and is not an `AbortSignal`.
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @example
 * await mapAsyncSettled({
 *   array: [1, 2],
 *   mapper: async (item) => {
 *     if (item === 2) {
 *       throw new Error("nope");
 *     }
 *     return item;
 *   },
 * })
 * // [
 * //   { status: "fulfilled", value: 1 },
 * //   { status: "rejected", reason: Error("nope") },
 * // ]
 */
export async function mapAsyncSettled<Item, Result>(
    mapAsyncSettledArguments: MapAsyncSettledArgumentsType<Item, Result>,
): Promise<PromiseSettledResult<Result>[]> {
    const { items, work } = prepareAsyncWork<Item>({
        functionName: "mapAsyncSettled",
        input: mapAsyncSettledArguments,
        array: mapAsyncSettledArguments?.array,
        workerName: "mapper",
        worker: mapAsyncSettledArguments?.mapper,
        options: asyncOptions(mapAsyncSettledArguments),
    });
    if (work.signal?.aborted) {
        throw work.signal.reason;
    }

    return runInPool({
        items,
        work,
        worker: mapAsyncSettledArguments.mapper,
        settle: true,
    });
}

/**
 * @returns Options with the omitted fields left absent.
 */
function asyncOptions(
    mapAsyncSettledArguments:
        | {
              concurrency?: unknown;
              signal?: AbortSignal;
              stopOnError?: unknown;
          }
        | null
        | undefined,
): AsyncWorkOptionsType {
    const options: AsyncWorkOptionsType = {};
    if (
        mapAsyncSettledArguments === null ||
        mapAsyncSettledArguments === undefined
    )
        return options;
    if (mapAsyncSettledArguments.concurrency !== undefined) {
        options.concurrency = mapAsyncSettledArguments.concurrency;
    }

    if (mapAsyncSettledArguments.signal !== undefined) {
        options.signal = mapAsyncSettledArguments.signal;
    }

    if (mapAsyncSettledArguments.stopOnError !== undefined) {
        options.stopOnError = mapAsyncSettledArguments.stopOnError;
    }

    return options;
}
