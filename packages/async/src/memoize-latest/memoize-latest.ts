import type { AnyFunctionType } from "../types/any-function.type.js";
import { forgetOnReject } from "../utils/forget.util.js";
import type { MemoizeLatestArgumentsType } from "./memoize-latest.type.js";

/** The last call that returned. */
type LatestCallType = {
    context: unknown;
    arguments_: unknown[];
    result: unknown;
};

/**
 * Returns a function that keeps the last call only: the same arguments give the
 * same result again.
 *
 * Use it for a value worked out from large lists or objects, such as a
 * filtered list: nothing is built from the arguments and nothing piles up.
 * `memoizeLatest(run)` is the same as `memoizeLatest({ run })`. Calls are the
 * same when they have as many arguments, each one is equal, and `this` is the
 * same object. An object that was changed in place is still the same object. A
 * call that throws is not kept, and neither is a promise that rejects. A
 * thenable that is not a `Promise` is kept like any other value, even when it
 * rejects. The type is that of `run`, so generics and overloads stay;
 * properties set on `run` are not copied. A promise comes back as a second
 * promise, so properties added to the first one, such as an `abort` method, are
 * not on it.
 *
 * @throws From the returned function, what `run` or `isEqual` throws.
 * @example
 * const getEven = memoizeLatest((list: number[]) =>
 *     list.filter((item) => item % 2 === 0),
 * );
 * const list = [1, 2, 3];
 * getEven(list) // [2]
 * getEven(list) === getEven(list) // true
 * @see {@link memoize} Keeps one result for each key.
 */
export function memoizeLatest<Run extends AnyFunctionType>(run: Run): Run;
export function memoizeLatest<Run extends AnyFunctionType>(
    memoizeLatestArguments: MemoizeLatestArgumentsType<Run>,
): Run;
export function memoizeLatest(
    input: AnyFunctionType | MemoizeLatestArgumentsType<AnyFunctionType>,
): unknown {
    const { run, isEqual = Object.is } = (
        typeof input === "function" ? { run: input } : input
    ) as {
        run: (this: unknown, ...arguments_: unknown[]) => unknown;
        isEqual?: (previous: unknown, next: unknown) => boolean;
    };
    let latest: LatestCallType | undefined;

    /** Gives the last result again, or runs and keeps this call. */
    return function memoized(this: unknown, ...arguments_: unknown[]): unknown {
        if (
            latest !== undefined &&
            latest.context === this &&
            latest.arguments_.length === arguments_.length &&
            latest.arguments_.every((previous, place) =>
                isEqual(previous, arguments_[place]),
            )
        ) {
            return latest.result;
        }

        const entry = {
            context: this,
            arguments_,
            result: forgetOnReject(run.apply(this, arguments_), () => {
                if (latest === entry) latest = undefined;
            }),
        };
        latest = entry;

        return entry.result;
    };
}
