/** What `run` receives on each attempt. */
export type PollContextType = {
    /** 1 for the first attempt. */
    attempt: number;
    /** Aborts when the call is stopped or takes longer than `timeout`. */
    signal: AbortSignal;
};

export type PollArgumentsType<Value> = {
    /** The check, run again and again. */
    run: (context: PollContextType) => Promise<Value> | Value;
    /**
     * Whether a result ends the polling.
     *
     * @defaultValue True for a truthy result.
     */
    shouldStop?: (value: Value) => boolean;
    /**
     * Milliseconds between the end of one attempt and the start of the next.
     *
     * @defaultValue 1000
     */
    interval?: number;
    /**
     * The most milliseconds the whole call may take. One longer than a timer
     * can wait is shortened to 2147483647, so leave it out for no limit.
     *
     * @defaultValue no limit
     */
    timeout?: number;
    /**
     * The most times `run` is called.
     *
     * @defaultValue no limit
     */
    maximumAttempts?: number;
    /** Stops the polling: the call rejects with the abort reason. */
    signal?: AbortSignal | undefined;
};
