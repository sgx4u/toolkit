export type CreateStaleWhileRevalidateCacheArgumentsType<Input, Value> = {
    /** Loads the value of an input. */
    load: (input: Input) => Value | PromiseLike<Value>;
    /**
     * Milliseconds a value is fresh after it arrives, 0 or more. With 0 every
     * `get` of a stored value also loads the next one.
     */
    timeToLive: number;
    /**
     * Milliseconds after `timeToLive` during which the stale value is still
     * returned, 0 or more. Past them, `get` waits for a load.
     *
     * @defaultValue Infinity
     */
    maximumStaleTime?: number;
    /**
     * The key of an input. Without it the input is the key, so two objects with
     * equal fields are two keys.
     *
     * @defaultValue The input.
     */
    getKey?: (input: Input) => unknown;
    /**
     * The most values to keep, a positive integer or `Infinity`. The one used
     * longest ago goes first.
     *
     * @defaultValue Infinity
     */
    maximumSize?: number;
    /**
     * Called when a load behind a stale value fails. The stale value is kept.
     * An error it throws, or a rejected promise it returns, is ignored.
     */
    onError?: (event: { input: Input; error: unknown }) => void;
    /**
     * The clock, in milliseconds.
     *
     * @defaultValue Date.now
     */
    now?: () => number;
};

export type PrimeArgumentsType<Input, Value> = {
    /** The input the value belongs to. */
    input: Input;
    /** The value to store as fresh. */
    value: Value;
};

/** A cache that answers with what it has while it loads what is newer. */
export type StaleWhileRevalidateCacheType<Input, Value> = {
    /** Returns the stored value, or loads it when there is none to return. */
    get: (input: Input) => Promise<Value>;
    /** Stores a value you already have, such as the answer to a save. */
    prime: (primeArguments: PrimeArgumentsType<Input, Value>) => void;
    /** Forgets the value of an input, so the next `get` waits for a load. */
    invalidate: (input: Input) => void;
    /** Forgets every value. */
    clear: () => void;
};
