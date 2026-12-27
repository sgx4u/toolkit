export type CreateSemaphoreArgumentsType = {
    /** How many holders there can be at once, a positive integer or `Infinity`. */
    permits: number;
};

/** The work to run while a permit is held. */
export type RunExclusiveArgumentsType<Value> = {
    /** The work. The permit is given back when it settles. */
    run: () => Promise<Value> | Value;
    /** Leaves the line while waiting: the call rejects with the abort reason. */
    signal?: AbortSignal | undefined;
};

/** A lock that a number of holders can have at the same time. */
export type SemaphoreType = {
    /** Waits for a permit, runs the work and gives the permit back, also when the work fails. */
    runExclusive: <Value>(
        runArguments: RunExclusiveArgumentsType<Value>,
    ) => Promise<Value>;
    /**
     * Waits for a permit and resolves with the function that gives it back.
     * Prefer `runExclusive`: a permit that is never given back blocks the rest.
     */
    acquire: (acquireArguments?: {
        /** Leaves the line while waiting: the call rejects with the abort reason. */
        signal?: AbortSignal | undefined;
    }) => Promise<() => void>;
    /** Whether every permit is taken, so the next caller has to wait. */
    isLocked: () => boolean;
};
