import type { AnyFunctionType } from "../types/any-function.type.js";
import type { RateLimitedRunType } from "../types/rate-limited.type.js";
import { assertWait } from "../utils/assert.util.js";
import { toDelay } from "../utils/delay.util.js";
import type { ThrottleArgumentsType } from "./throttle.type.js";

/**
 * Returns a function that runs at most once per interval, however often it is
 * called.
 *
 * Use it for work that should keep up with a stream of calls: showing the
 * position of a scroll or the progress of an upload. The first call runs at
 * once and the newest call of the interval runs at its end, with its arguments
 * and its `this`, so the last value is not lost. A call returns the result of
 * the last run so far, which is `undefined` before the first.
 *
 * `cancel` drops the run that waits and ends the interval. `flush` runs the
 * waiting call at once and starts an interval. A throw of `run` in a delayed
 * run comes out of the timer, not of a call. A rejected promise of such a run
 * is not handled for you, so handle it inside `run`.
 *
 * An `interval` over 2147483647 milliseconds, about 24.8 days, is cut to that,
 * and so is `Infinity`.
 *
 * @throws {@link RangeError} When `interval` is not a number of at least 0, or when `leading` and `trailing` are both off.
 * @throws From a call that runs at once or from `flush`, what `run` throws.
 * @example
 * const report = throttle({ run: (percent: number) => percent, interval: 100 });
 * report(10) // 10
 * report(20) // 10
 * report.flush() // 20
 * @see {@link debounce} Waits until the calls stop.
 * @see {@link throttleByAnimationFrame} Runs once per frame of the screen.
 */
export function throttle<Run extends AnyFunctionType>({
    run,
    interval,
    leading = true,
    trailing = true,
}: ThrottleArgumentsType<Run>): RateLimitedRunType<Run> {
    assertWait({
        functionName: "throttle",
        name: "interval",
        value: interval,
    });
    if (!leading && !trailing) {
        throw new RangeError(
            "throttle: trailing must be true when leading is false, received false",
        );
    }

    type This = ThisParameterType<Run>;
    type Arguments = Parameters<Run>;
    type Result = ReturnType<Run>;
    const call = run as unknown as (
        this: This,
        ...arguments_: Arguments
    ) => Result;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let waiting: { context: This; arguments_: Arguments } | undefined;
    let result: Result | undefined;

    /** Holds runs back for one interval. */
    function startInterval(): void {
        clearTimeout(timer);
        timer = setTimeout(finishInterval, toDelay(interval));
    }

    /** Ends an interval, and starts the next one when a call waited. */
    function finishInterval(): void {
        timer = undefined;
        runWaiting();
    }

    /** Runs the waiting call, if there is one, in a new interval. */
    function runWaiting(): void {
        const next = waiting;
        if (next === undefined) return;

        waiting = undefined;
        startInterval();
        result = call.apply(next.context, next.arguments_);
    }

    /** Runs this call at once, or keeps it for the end of the interval. */
    function throttled(
        this: This,
        ...arguments_: Arguments
    ): Result | undefined {
        const isHeld = timer !== undefined;
        if (!isHeld) startInterval();

        if (!isHeld && leading) {
            result = call.apply(this, arguments_);
        } else if (trailing) {
            waiting = { context: this, arguments_ };
        }

        return result;
    }

    return Object.assign(throttled, {
        cancel: (): void => {
            clearTimeout(timer);
            timer = undefined;
            waiting = undefined;
        },
        flush: (): Result | undefined => {
            runWaiting();

            return result;
        },
        isPending: (): boolean => waiting !== undefined,
    });
}
