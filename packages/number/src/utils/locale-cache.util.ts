/** The most values one cache keeps. */
const maximumEntries = 100;

/**
 * The value `cache` holds for `key`, which `read` works out the first time. The
 * cache is bounded, so locale tags from outside cannot fill the memory.
 */
export function readCached<Value>(
    cache: Map<string, Value>,
    key: string,
    read: () => Value,
): Value {
    const cached = cache.get(key);
    if (cached !== undefined) return cached;

    const value = read();
    if (cache.size >= maximumEntries) cache.clear();
    cache.set(key, value);

    return value;
}
