export type CreateExpiringValueArgumentsType<Value> = {
    /** Loads the value, such as an access token. */
    load: () => Value | PromiseLike<Value>;
    /**
     * Milliseconds the value lasts, counted from when its load started: a number
     * above 0, or a function that reads it from the loaded value, such as from
     * `expiresIn`. A value the function gives 0 or less is returned but not used
     * again.
     */
    timeToLive: number | ((value: Value) => number);
    /**
     * Milliseconds before the end from which `get` loads a fresh value, 0 or
     * more. It must be below a `timeToLive` given as a number. When the
     * `timeToLive` function gives no more than this, every `get` loads again.
     *
     * @defaultValue 0
     */
    renewBefore?: number;
    /**
     * Called when a renewal fails while the old value still lasts, so `get`
     * answers with the old one. An error it throws, or a rejected promise it
     * returns, is ignored.
     */
    onError?: (event: { error: unknown }) => void;
    /**
     * The clock, in milliseconds.
     *
     * @defaultValue Date.now
     */
    now?: () => number;
};

/** One loaded value that is renewed when it runs out. */
export type ExpiringValueType<Value> = {
    /** Returns the value, after loading it when there is none that lasts. */
    get: () => Promise<Value>;
    /**
     * Forgets the value, such as after the server refused a token. A load that
     * is still running does not set it.
     */
    clear: () => void;
};
