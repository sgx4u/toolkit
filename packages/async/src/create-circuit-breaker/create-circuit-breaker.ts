import { CircuitOpenError } from "../circuit-open-error/circuit-open-error.js";
import { isAbortError } from "../is-abort-error/is-abort-error.js";
import { assertCount, assertPositive } from "../utils/assert.util.js";
import { report } from "../utils/report.util.js";
import type {
    CircuitBreakerType,
    CircuitStateType,
    CreateCircuitBreakerArgumentsType,
} from "./create-circuit-breaker.type.js";

/**
 * Stops calling a service that keeps failing, and tries it again later.
 *
 * Calls run as usual until `failureThreshold` of them fail in a row. Then every
 * call rejects at once with a `CircuitOpenError`, so your users do not wait and
 * the service gets room to recover. After `openDuration` one call is let
 * through: when it works the circuit closes, and when it fails the wait starts
 * again. A call that resolves has worked, so throw for an answer that means the
 * service is down: `fetch` resolves for a 503.
 *
 * Make one breaker for each service and keep it. It counts inside one process
 * only. Put `retry` inside `run`, so that a call counts as failed after its
 * last attempt, or refuse to retry a `CircuitOpenError`. A call without a time
 * limit that never ends is never counted, so give it one with `withTimeout`.
 *
 * @throws {@link RangeError} When `failureThreshold` is not a positive integer or `Infinity`, or when `openDuration` is not above 0.
 * @throws As a rejection of `run`, a {@link CircuitOpenError} when the call was not made, the error of the call, or what `isFailure` throws.
 * @example
 * const payments = createCircuitBreaker({ failureThreshold: 3 });
 * await payments.run(async () => "paid") // "paid"
 * payments.getState() // "closed"
 * @see {@link CircuitOpenError} Says how long to wait.
 * @see {@link retry} Tries one call again.
 */
export function createCircuitBreaker({
    failureThreshold = 5,
    openDuration = 30_000,
    isFailure = () => true,
    onStateChange,
}: CreateCircuitBreakerArgumentsType = {}): CircuitBreakerType {
    assertCount({
        functionName: "createCircuitBreaker",
        name: "failureThreshold",
        value: failureThreshold,
    });
    assertPositive({
        functionName: "createCircuitBreaker",
        name: "openDuration",
        value: openDuration,
    });

    let state: CircuitStateType = "closed";
    let failures = 0;
    let openedAt = 0;
    // A call that started before the last change of state says nothing about
    // the service now, so its end is not counted.
    let period = 0;

    /** Changes the state and starts counting anew. */
    function enter(next: CircuitStateType): void {
        failures = 0;
        period += 1;
        if (next === state) return;
        state = next;
        report(onStateChange, next);
    }

    /** Refuses the call, or lets it through as the trial. */
    function admit(): void {
        if (state === "closed") return;
        const left = openedAt + openDuration - performance.now();
        if (state === "half-open" || left > 0) {
            throw new CircuitOpenError({
                retryAfter: state === "half-open" ? 0 : left,
            });
        }

        enter("half-open");
    }

    /** Counts a call that worked. */
    function succeed(): void {
        failures = 0;
        if (state === "half-open") enter("closed");
    }

    /** Counts a call that threw. */
    function fail(error: unknown): void {
        if (isAbortError(error)) {
            // The trial was given up. `openedAt` stays, so the next call is
            // the trial.
            if (state === "half-open") enter("open");
            return;
        }

        let isCounted = true;
        try {
            isCounted = isFailure(error);
        } finally {
            // Also when `isFailure` throws: a trial that is never counted would
            // leave the circuit half-open for ever.
            if (!isCounted) succeed();
            else if (state === "half-open" || ++failures >= failureThreshold) {
                openedAt = performance.now();
                enter("open");
            }
        }
    }

    return {
        run: async (call) => {
            admit();
            const startedIn = period;
            try {
                const value = await call();
                if (startedIn === period) succeed();

                return value;
            } catch (error) {
                if (startedIn === period) fail(error);
                throw error;
            }
        },
        getState: () => state,
        reset: () => enter("closed"),
    };
}
