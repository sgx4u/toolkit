/** Arguments for {@link withTimeout}. */
export type WithTimeoutArgumentsType<Value> = {
    /** The work. Stop it when the signal aborts. */
    run: (signal: AbortSignal) => Promise<Value>;
    /** The most milliseconds to wait. */
    timeout: number;
    /** Stops the wait: the call rejects with the abort reason. */
    signal?: AbortSignal | undefined;
};
