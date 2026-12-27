/** Why a value left the cache. */
export type EvictionReasonType = "expired" | "size" | "replaced" | "deleted";

/** A value that left the cache. */
export type EvictionType<Key, Value> = {
    /** The key it was under. */
    key: Key;
    /** The value that left. */
    value: Value;
    /**
     * `expired` when its time ran out, `size` when the cache had no room for it,
     * `replaced` when another value was set under its key, and `deleted` after
     * `delete` or `clear`.
     */
    reason: EvictionReasonType;
};

export type CreateCacheArgumentsType<Key, Value> = {
    /**
     * The most entries to keep, a positive integer or `Infinity`.
     *
     * @defaultValue Infinity
     */
    maximumSize?: number;
    /**
     * The most the weights of the entries may add up to, above 0. It needs
     * `getWeight`. A value heavier than this on its own is not kept.
     *
     * @defaultValue Infinity
     */
    maximumWeight?: number;
    /**
     * The weight of one entry, such as its size in bytes: 0 or more, and not
     * `Infinity`. It is asked once, when the value is set, and only when
     * `maximumWeight` is given.
     */
    getWeight?: (entry: { key: Key; value: Value }) => number;
    /**
     * Milliseconds a value lasts after it is set, above 0. Reading it does not
     * make it last longer.
     *
     * @defaultValue Infinity
     */
    timeToLive?: number;
    /**
     * Called for each value that leaves, after the cache has changed. An error
     * it throws reaches whoever called the cache, once every value that left
     * with it has been reported. Of several errors, the first is thrown.
     * A promise it returns is not awaited, and its rejection is ignored.
     */
    onEvict?: (eviction: EvictionType<Key, Value>) => void;
    /**
     * The clock, in milliseconds.
     *
     * @defaultValue Date.now
     */
    now?: () => number;
};

export type CacheSetArgumentsType<Key, Value> = {
    /** The key to store under, compared as a `Map` compares keys. */
    key: Key;
    /** The value to store. `undefined` is a value like any other. */
    value: Value;
    /**
     * Milliseconds this value lasts, in place of the `timeToLive` of the cache.
     * With 0 or less it has expired already and is not kept.
     */
    timeToLive?: number;
};

/** An in-memory cache with a limit on its size and on the age of a value. */
export type CacheType<Key, Value> = {
    /**
     * Returns the value of a key and marks it as used last. `undefined` when
     * there is none; `has` tells that apart from a stored `undefined`.
     */
    get: (key: Key) => Value | undefined;
    /** Whether the key holds a value. It does not count as a use. */
    has: (key: Key) => boolean;
    /** Stores a value and makes room for it. */
    set: (setArguments: CacheSetArgumentsType<Key, Value>) => void;
    /** Removes a key. True when it held a value. */
    delete: (key: Key) => boolean;
    /** Removes every key. */
    clear: () => void;
    /** Removes every expired entry now and returns how many there were. */
    purgeExpired: () => number;
    /**
     * Lists the entries that still last, the one used longest ago first, so
     * setting them again in this order keeps the order of use. It does not count
     * as a use and removes nothing. The list is a copy: deleting while going
     * through it is safe.
     */
    entries: () => [key: Key, value: Value][];
    /** The entries held, expired ones that were not removed yet included. */
    readonly size: number;
};
