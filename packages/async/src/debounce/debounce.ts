import type { AnyFunctionType } from "../types/any-function.type.js";
import type { RateLimitedRunType } from "../types/rate-limited.type.js";
import { createDebounced } from "../utils/debounce.util.js";
import { assertWait } from "../utils/assert.util.js";
import type { DebounceArgumentsType } from "./debounce.type.js";

/**
 * Returns a function that runs only after its calls stop for a while.
 *
 * Use it for work that should happen once after a burst: saving while someone
 * types, or laying out a page after a resize. The run gets the arguments and
 * the `this` of the newest call. With `leading` the first call also runs at
 * once, and a single call runs one time only. A call returns the result of the
 * last run so far, which is `undefined` before the first.
 *
 * `cancel` drops the run that waits, as when a component goes away. `flush`
 * runs it at once, as before a page is left. A throw of `run` in a delayed run
 * comes out of the timer, not of a call. A rejected promise of such a run is
 * not handled for you, so handle it inside `run`.
 *
 * A time over 2147483647 milliseconds, about 24.8 days, is cut to that, and so
 * is a `wait` of `Infinity`. A `maximumWait` of `Infinity` is no limit.
 *
 * @throws {@link RangeError} When `wait` is not a number of at least 0, when `maximumWait` is not a number of at least `wait`, or when `leading` and `trailing` are both off.
 * @throws From a call with `leading` or from `flush`, what `run` throws.
 * @example
 * const save = debounce({ run: (text: string) => text.length, wait: 500 });
 * save("a");
 * save("ab");
 * save.isPending() // true
 * save.flush() // 2
 * @see {@link throttle} Runs at a steady rate during the calls.
 * @see {@link debounceAsync} Gives every caller the result of an async run.
 * @see {@link debounceByKey} Has a timer for each key.
 */
export function debounce<Run extends AnyFunctionType>({
    run,
    wait,
    leading = false,
    trailing = true,
    maximumWait = Number.POSITIVE_INFINITY,
}: DebounceArgumentsType<Run>): RateLimitedRunType<Run> {
    assertWait({ functionName: "debounce", name: "wait", value: wait });
    assertWait(
        {
            functionName: "debounce",
            name: "maximumWait",
            value: maximumWait,
        },
        wait,
    );
    if (!leading && !trailing) {
        throw new RangeError(
            "debounce: trailing must be true when leading is false, received false",
        );
    }

    return createDebounced({
        run: run as unknown as (
            this: ThisParameterType<Run>,
            ...arguments_: Parameters<Run>
        ) => ReturnType<Run>,
        wait,
        isLeading: leading,
        isTrailing: trailing,
        maximumWait,
    });
}
