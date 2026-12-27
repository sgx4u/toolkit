import type { CircuitOpenErrorArgumentsType } from "./circuit-open-error.type.js";

/**
 * The error `createCircuitBreaker` rejects with when it does not make a call,
 * because the service has been failing.
 *
 * @example
 * const error = new CircuitOpenError({ retryAfter: 1500 });
 * error.retryAfter // 1500
 * error.message // "The circuit is open: the call was not made"
 * @see {@link createCircuitBreaker} Rejects with it.
 */
export class CircuitOpenError extends Error {
    /**
     * Milliseconds until the next trial call may run. It is 0 while a trial
     * call is going on.
     */
    readonly retryAfter: number;

    /** Keeps how long to wait. */
    constructor({ retryAfter }: CircuitOpenErrorArgumentsType) {
        super("The circuit is open: the call was not made");
        this.name = "CircuitOpenError";
        this.retryAfter = retryAfter;
    }
}
