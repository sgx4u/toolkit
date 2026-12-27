/**
 * The three methods a store needs, as `localStorage`, `sessionStorage` and
 * React Native's `AsyncStorage` have them. Each may answer directly or with a
 * promise.
 */
export type StorageLikeType = {
    /** Returns the text under a key, or `null` when there is none. */
    getItem: (key: string) => string | null | PromiseLike<string | null>;
    /** Stores a text under a key. */
    setItem: (key: string, value: string) => unknown;
    /** Removes a key. */
    removeItem: (key: string) => unknown;
};

/** A call of the storage that failed. */
export type StorageCacheErrorType = {
    /** What was being done. */
    operation: "read" | "write" | "remove";
    /** The key, without the prefix. */
    key: string;
    /** What the storage threw or rejected with. */
    error: unknown;
};

export type CreateStorageCacheArgumentsType = {
    /**
     * The store, or a function that returns it. Pass `() => localStorage` in a
     * browser: reading that property can itself throw, and it does not exist on
     * a server.
     */
    storage: StorageLikeType | (() => StorageLikeType);
    /**
     * Text put before every key, such as `"my-app:v1:"`, to keep this cache
     * apart from other data.
     *
     * @defaultValue ""
     */
    prefix?: string;
    /**
     * Milliseconds a value lasts after it is set, above 0.
     *
     * @defaultValue Infinity
     */
    timeToLive?: number;
    /**
     * Called when the storage fails, such as when it is full or blocked. An
     * error it throws, or a rejected promise it returns, is ignored.
     */
    onError?: (event: StorageCacheErrorType) => void;
    /**
     * The clock, in milliseconds.
     *
     * @defaultValue Date.now
     */
    now?: () => number;
};

export type StorageCacheSetArgumentsType<Value> = {
    /** The key to store under, without the prefix. */
    key: string;
    /** A value that JSON can write. */
    value: Value;
    /**
     * Milliseconds this value lasts, in place of the `timeToLive` of the cache.
     * With 0 or less the key is removed.
     */
    timeToLive?: number;
};

/** A cache kept in a storage the caller passes. */
export type StorageCacheType<Value> = {
    /** Resolves with the stored value, or `undefined` when there is none. */
    get: (key: string) => Promise<Value | undefined>;
    /** Resolves with whether the key holds a value, `undefined` included. */
    has: (key: string) => Promise<boolean>;
    /** Stores a value. Resolves with whether it was stored. */
    set: (
        setArguments: StorageCacheSetArgumentsType<Value>,
    ) => Promise<boolean>;
    /** Removes a key. */
    delete: (key: string) => Promise<void>;
};
