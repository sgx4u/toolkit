import type { RateLimitedType } from "../types/rate-limited.type.js";
import { toDelay } from "./delay.util.js";

/** The `this` and the arguments of a call that waits for its run. */
type WaitingCallType<This, Arguments> = {
    context: This;
    arguments_: Arguments;
};

/**
 * The timers of a debounced function, for arguments that are already checked.
 *
 * @example
 * const save = createDebounced({
 *     run: (text: string) => text,
 *     wait: 200,
 *     isLeading: false,
 *     isTrailing: true,
 *     maximumWait: Number.POSITIVE_INFINITY,
 * });
 * save("a");
 * save.flush() // "a"
 */
export function createDebounced<This, Arguments extends unknown[], Result>({
    run,
    wait,
    isLeading,
    isTrailing,
    maximumWait,
}: {
    run: (this: This, ...arguments_: Arguments) => Result;
    wait: number;
    isLeading: boolean;
    isTrailing: boolean;
    maximumWait: number;
}): RateLimitedType<This, Arguments, Result> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let maximumTimer: ReturnType<typeof setTimeout> | undefined;
    let waiting: WaitingCallType<This, Arguments> | undefined;
    let result: Result | undefined;

    /** Ends both timers, so that the next call starts over. */
    function stopTimers(): void {
        clearTimeout(timer);
        clearTimeout(maximumTimer);
        timer = undefined;
        maximumTimer = undefined;
    }

    /** Runs the waiting call, if there is one. */
    function runWaiting(): void {
        const call = waiting;
        waiting = undefined;
        if (call !== undefined) {
            result = run.apply(call.context, call.arguments_);
        }
    }

    /** Ends a stretch of calls after `wait` without one. */
    function finish(): void {
        stopTimers();
        runWaiting();
    }

    /** Runs during calls that do not stop. */
    function reachMaximum(): void {
        maximumTimer = undefined;
        // Without a trailing run, the next call is a first call again.
        if (isTrailing) runWaiting();
        else stopTimers();
    }

    /** Restarts the quiet time, and runs or keeps this call. */
    function debounced(
        this: This,
        ...arguments_: Arguments
    ): Result | undefined {
        const isFirst = timer === undefined;
        clearTimeout(timer);
        timer = setTimeout(finish, toDelay(wait));
        if (maximumWait !== Number.POSITIVE_INFINITY) {
            maximumTimer ??= setTimeout(reachMaximum, toDelay(maximumWait));
        }

        if (isFirst && isLeading) {
            result = run.apply(this, arguments_);
        } else if (isTrailing) {
            waiting = { context: this, arguments_ };
        }

        return result;
    }

    return Object.assign(debounced, {
        cancel: (): void => {
            stopTimers();
            waiting = undefined;
        },
        flush: (): Result | undefined => {
            if (waiting !== undefined) finish();

            return result;
        },
        isPending: (): boolean => waiting !== undefined,
    });
}
