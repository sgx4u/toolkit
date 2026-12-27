import type { AnyFunctionType } from "../types/any-function.type.js";
import { forgetOnReject } from "../utils/forget.util.js";
import type { OnceType } from "./once.type.js";

/**
 * Returns a function that runs on its first call only and gives that first
 * result ever after.
 *
 * Use it to set something up when it is first needed, such as a client or a
 * connection. Later arguments are not looked at. A call that throws is not
 * kept, and neither is a promise that rejects, so the next call runs again;
 * calls made while a promise is pending share it. A call that `run` makes to
 * the returned function before it has returned runs it again.
 *
 * The type is that of `run`, so generics and overloads stay. A later call of a
 * generic `run` is typed by its own arguments but gets the first result.
 * Properties set on `run` are not copied. A promise comes back as a second
 * promise, so properties added to the first one, such as an `abort` method, are
 * not on it. A thenable that is not a `Promise` is kept like any other value,
 * even when it rejects.
 *
 * @throws From the returned function, what `run` throws.
 * @example
 * let count = 0;
 * const getId = once(() => ++count);
 * getId() // 1
 * getId() // 1
 * getId.reset();
 * getId() // 2
 * @see {@link memoize} Keeps one result for each argument.
 */
export function once<Run extends AnyFunctionType>(run: Run): OnceType<Run> {
    const call = run as unknown as (
        this: unknown,
        ...arguments_: unknown[]
    ) => unknown;
    let kept: { result: unknown } | undefined;

    /** Gives the kept result, or runs and keeps it. */
    function runOnce(this: unknown, ...arguments_: unknown[]): unknown {
        if (kept !== undefined) return kept.result;

        const result = call.apply(this, arguments_);
        const entry = {
            result: forgetOnReject(result, () => {
                if (kept === entry) kept = undefined;
            }),
        };
        kept = entry;

        return entry.result;
    }

    return Object.assign(runOnce, {
        reset: (): void => {
            kept = undefined;
        },
    }) as unknown as OnceType<Run>;
}
