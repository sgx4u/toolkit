/** What a `CircuitOpenError` is made of. */
export type CircuitOpenErrorArgumentsType = {
    /** Milliseconds until the next trial call may run, 0 or more. */
    retryAfter: number;
};
