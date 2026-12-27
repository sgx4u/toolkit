import { assertWait } from "../utils/assert.util.js";
import { createInFlight } from "../utils/in-flight.util.js";
import { report } from "../utils/report.util.js";
import { createStore } from "../utils/store.util.js";
import type {
    CreateStaleWhileRevalidateCacheArgumentsType,
    StaleWhileRevalidateCacheType,
} from "./create-stale-while-revalidate-cache.type.js";

/** A stored value and the time it stops being fresh. */
type EntryType<Value> = { value: Value; staleAt: number };

/**
 * Returns a cache that answers at once with a stale value and loads the fresh
 * one in the background.
 *
 * A fresh value is returned as it is. A stale one is returned too, and one load
 * starts for its key; a later `get` gets what that load brought. With no value,
 * or one past `maximumStaleTime`, `get` waits for the load and rejects with its
 * error. A failed background load keeps the stale value and is told to
 * `onError`; the next `get` tries again. Callers who arrive together share a
 * load. A load that `prime`, `invalidate` or `clear` overtook stores nothing.
 *
 * @throws {@link RangeError} When `timeToLive` or `maximumStaleTime` is negative or `NaN`, or `maximumSize` is not a positive integer or `Infinity`.
 * @throws As a rejection of `get`, the error of `load` when there is no value to return.
 * @example
 * const rates = createStaleWhileRevalidateCache({
 *     load: async (currency: string) => ({ currency, rate: 83 }),
 *     timeToLive: 60_000,
 *     maximumStaleTime: 600_000,
 * });
 * await rates.get("INR") // { currency: "INR", rate: 83 }
 * @see {@link memoizeAsync} Makes callers wait for the fresh value.
 */
export function createStaleWhileRevalidateCache<Input = void, Value = unknown>({
    load,
    timeToLive,
    maximumStaleTime = Number.POSITIVE_INFINITY,
    getKey = (input) => input,
    maximumSize = Number.POSITIVE_INFINITY,
    onError,
    now = Date.now,
}: CreateStaleWhileRevalidateCacheArgumentsType<
    Input,
    Value
>): StaleWhileRevalidateCacheType<Input, Value> {
    const functionName = "createStaleWhileRevalidateCache";
    assertWait({ functionName, name: "timeToLive", value: timeToLive });
    assertWait({
        functionName,
        name: "maximumStaleTime",
        value: maximumStaleTime,
    });
    const store = createStore<unknown, EntryType<Value>>(functionName, {
        maximumSize,
        now,
    });
    const calls = createInFlight<Value>();

    /** Stores a value as fresh from now. */
    function keep(key: unknown, value: Value): void {
        store.set({
            key,
            value: { value, staleAt: now() + timeToLive },
            timeToLive: timeToLive + maximumStaleTime,
        });
    }

    /** Joins the running load of a key, or starts one. */
    function reload(key: unknown, input: Input): Promise<Value> {
        return calls.run({
            key,
            load: () => load(input),
            keep: (value) => keep(key, value),
        });
    }

    return {
        async get(input) {
            const key = getKey(input);
            const entry = store.get(key);
            if (!entry) return reload(key, input);

            // Only the call that starts the load reports its failure.
            if (now() >= entry.staleAt && !calls.has(key)) {
                reload(key, input).catch((error: unknown) => {
                    report(onError, { input, error });
                });
            }

            return entry.value;
        },
        prime({ input, value }) {
            const key = getKey(input);
            calls.delete(key);
            keep(key, value);
        },
        invalidate(input) {
            const key = getKey(input);
            calls.delete(key);
            store.delete(key);
        },
        clear() {
            calls.clear();
            store.clear();
        },
    };
}
