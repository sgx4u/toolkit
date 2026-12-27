/**
 * `"closed"` makes every call, `"open"` makes none, and `"half-open"` waits
 * for the one call that tries whether the service works again.
 */
export type CircuitStateType = "closed" | "open" | "half-open";

/** Arguments of `createCircuitBreaker`. */
export type CreateCircuitBreakerArgumentsType = {
    /**
     * How many calls in a row must fail before calls stop.
     *
     * @defaultValue `5`
     */
    failureThreshold?: number;
    /**
     * Milliseconds without calls before one is tried again.
     *
     * @defaultValue `30_000`
     */
    openDuration?: number;
    /**
     * Whether an error means that the service is failing. Return `false` for
     * one that is about the request, such as a 404: it counts as a call that
     * worked, because the service answered. When it throws, the call counts as
     * failed and rejects with what it threw.
     *
     * @defaultValue every error counts. An `AbortError` is never asked about
     * and never counts. A signal aborted with a reason of your own rejects with
     * that reason, which is an error like any other.
     */
    isFailure?: (error: unknown) => boolean;
    /**
     * Is told each new state, such as for a log or an alert. An error it
     * throws is dropped.
     */
    onStateChange?: (state: CircuitStateType) => void;
};

/** A breaker around the calls to one service. */
export type CircuitBreakerType = {
    /**
     * Makes the call, or rejects with a `CircuitOpenError` without making it.
     * What the call gives or throws is passed on as it is.
     */
    run: <Value>(call: () => Value | PromiseLike<Value>) => Promise<Value>;
    /**
     * The state now. After `openDuration` it stays `"open"` until the next
     * call is tried.
     */
    getState: () => CircuitStateType;
    /** Closes the circuit and forgets the failures. */
    reset: () => void;
};
