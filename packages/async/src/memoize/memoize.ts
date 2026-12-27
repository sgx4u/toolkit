import type { AnyFunctionType } from "../types/any-function.type.js";
import { forgetOnReject } from "../utils/forget.util.js";
import type {
    MemoizeArgumentsType,
    MemoizedType,
    SingleArgumentType,
} from "./memoize.type.js";

/**
 * Returns a function that keeps its results, so that the same key runs once.
 *
 * `memoize(run)` is for a function of at most one argument, which is the key.
 * A function with a second parameter, an optional or defaulted one too, or a
 * rest parameter needs a `getKey`. Only the first argument of a call is passed
 * on, so the function you get back can be given to `map` or `Array.from`, which
 * add an index.
 * `memoize({ run, getKey })` takes a function of any number of arguments and
 * the key `getKey` gives. The key does not include `this`, so give a `getKey`
 * that reads it when one memoized method serves several objects. A call that
 * throws is not kept, and neither is a promise that rejects; calls made while
 * a promise is pending share it. A thenable that is not a `Promise` is kept
 * like any other value, even when it rejects. Of an overloaded function the
 * types check the last overload only.
 *
 * The type is that of `run`, so generics and overloads stay. Properties set on
 * `run` are not copied, and `cache` holds what `run` returns for any argument.
 * A promise comes back as a second promise, so properties added to the first
 * one, such as an `abort` method, are not on it.
 *
 * Every result stays until `clear` or a delete from `cache`, so use it where
 * the keys are few.
 *
 * @throws {@link RangeError} When `getKey` is not given and `run.length` is over 1.
 * @throws From the returned function, what `run` or `getKey` throws.
 * @decision Without `getKey` the arguments after the first are ignored and do not throw, so that no argument outside the key can change a kept result and `list.map(kept)` works.
 * @example
 * const square = memoize((value: number) => value * value);
 * square(3) // 9
 * square.cache.has(3) // true
 *
 * const add = memoize({
 *     run: (first: number, second: number) => first + second,
 *     getKey: (first, second) => `${first},${second}`,
 * });
 * add(1, 2) // 3
 * @see {@link memoizeLatest} Keeps only the last call, so it cannot grow.
 * @see {@link once} Runs one time, whatever the arguments.
 */
export function memoize<Run extends AnyFunctionType>(
    run: Run,
    ...refused: SingleArgumentType<Parameters<Run>> extends never
        ? [getKeyIsNeeded: never]
        : []
): MemoizedType<Run, Parameters<Run>[0]>;
export function memoize<Run extends AnyFunctionType, Key>(
    memoizeArguments: MemoizeArgumentsType<Run, Key>,
): MemoizedType<Run, Key>;
export function memoize(
    input: AnyFunctionType | MemoizeArgumentsType<AnyFunctionType, unknown>,
): unknown {
    const run = (typeof input === "function" ? input : input.run) as (
        this: unknown,
        ...arguments_: unknown[]
    ) => unknown;
    const getKey = (typeof input === "function" ? undefined : input.getKey) as
        typeof run | undefined;
    if (getKey === undefined && run.length > 1) {
        throw new RangeError(
            `memoize: run.length must be at most 1 without getKey, received ${run.length}`,
        );
    }

    const cache = new Map<unknown, unknown>();

    /** Gives the kept result of the key, or runs and keeps it. */
    function memoized(this: unknown, ...arguments_: unknown[]): unknown {
        // Without a `getKey` only the key is passed on, so no other argument
        // can change the result that is kept for it.
        const passed =
            getKey === undefined ? arguments_.slice(0, 1) : arguments_;
        const key =
            getKey === undefined ? passed[0] : getKey.apply(this, passed);
        if (cache.has(key)) return cache.get(key);

        const kept: unknown = forgetOnReject(run.apply(this, passed), () => {
            if (cache.get(key) === kept) cache.delete(key);
        });
        cache.set(key, kept);

        return kept;
    }

    return Object.assign(memoized, { cache, clear: () => cache.clear() });
}
