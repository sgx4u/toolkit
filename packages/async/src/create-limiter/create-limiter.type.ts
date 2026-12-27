/** Arguments for {@link createLimiter}. */
export type CreateLimiterArgumentsType = {
    /**
     * How many tasks run at once at most.
     *
     * @defaultValue no limit
     */
    concurrency?: number;
    /**
     * How many tasks start in any one `interval` at most, or what their costs
     * add up to at most.
     *
     * @defaultValue no limit
     */
    limit?: number;
    /**
     * The length in milliseconds of the window `limit` counts in.
     *
     * @defaultValue 1000
     */
    interval?: number;
};

/** One task for a limiter. */
export type LimiterArgumentsType<Value> = {
    /** The work, called when the limits allow it. */
    run: () => Promise<Value>;
    /**
     * How much of `limit` this task uses, such as its number of tokens. A
     * negative or `NaN` cost is `0`. It does not count for `concurrency`.
     *
     * @defaultValue 1
     */
    cost?: number;
    /** Drops the task while it waits: its promise rejects with the reason. */
    signal?: AbortSignal | undefined;
};

/** Queues a task and resolves with its result. */
export type LimiterType = <Value>(
    task: LimiterArgumentsType<Value>,
) => Promise<Value>;
