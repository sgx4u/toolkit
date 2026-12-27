import { createStore } from "../utils/store.util.js";
import type {
    CacheType,
    CreateCacheArgumentsType,
} from "./create-cache.type.js";

/**
 * Returns an in-memory cache that evicts the entry used longest ago and forgets
 * values that are too old.
 *
 * Give `maximumSize` for a least recently used cache, `timeToLive` for one
 * whose values expire, or both. Without either it keeps everything, like a
 * `Map`. There is no timer: an expired value is removed when it is read, when a
 * later write finds it among the entries used longest ago, or by
 * `purgeExpired`. Until then it takes room like any other. `get` and `set`
 * count as a use, `has` does not. Reading and writing cost about the same at
 * any size, averaged over many calls; `clear` and `purgeExpired` visit every
 * entry. When `set` replaces a value that still lasts by the same value,
 * `onEvict` is not called.
 *
 * @throws {@link RangeError} When `maximumSize` is not a positive integer or `Infinity`, when `maximumWeight` or `timeToLive` is not above 0, when `maximumWeight` comes without `getWeight`, or, from `set`, when a weight is negative, `NaN` or `Infinity` or a `timeToLive` is `NaN`.
 * @throws From a method, what `getWeight` or `onEvict` throws.
 * @example
 * // A least recently used cache.
 * const users = createCache<string, string>({ maximumSize: 2 });
 * users.set({ key: "a", value: "Asha" });
 * users.set({ key: "b", value: "Ben" });
 * users.get("a"); // "Asha"
 * users.set({ key: "c", value: "Chen" });
 * users.has("b") // false
 * @example
 * // A cache whose values expire.
 * const prices = createCache<string, number>({ timeToLive: 60_000 });
 * prices.set({ key: "tea", value: 4 });
 * prices.get("tea") // 4
 * @example
 * // Forget everything about one user.
 * const pages = createCache<string, string>({ maximumSize: 100 });
 * pages.set({ key: "user:7:profile", value: "Asha" });
 * for (const [key] of pages.entries()) {
 *     if (key.startsWith("user:7:")) pages.delete(key);
 * }
 * pages.size // 0
 * @see {@link memoizeAsync} Caches the results of an async function.
 * @see {@link createStorageCache} Keeps values in `localStorage` or another store.
 */
export function createCache<Key = string, Value = unknown>(
    cacheArguments: CreateCacheArgumentsType<Key, Value> = {},
): CacheType<Key, Value> {
    return createStore("createCache", cacheArguments);
}
