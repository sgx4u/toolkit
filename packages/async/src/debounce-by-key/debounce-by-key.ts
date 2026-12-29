import type { AnyFunctionType } from "../types/any-function.type.js";
import type { RateLimitedType } from "../types/rate-limited.type.js";
import { createDebounced } from "../utils/debounce.util.js";
import { assertWait } from "../utils/assert.util.js";
import type {
    DebounceByKeyArgumentsType,
    DebouncedByKeyType,
} from "./debounce-by-key.type.js";

/**
 * Returns a function that debounces the calls of each key on their own.
 *
 * Use it to save the rows of a table or several open documents: with one shared
 * {@link debounce}, a change to the second row would drop the save of the
 * first. The run of a key gets the arguments and the `this` of its newest
 * call. A key is forgotten when it runs, so keys do not pile up.
 *
 * `cancel`, `flush` and `isPending` act on one key, or on every key when called
 * with nothing. `flush` returns what the runs returned, so async saves can be
 * awaited. A throw of one run does not stop `flush` from making the others.
 *
 * A time over 2147483647 milliseconds, about 24.8 days, is cut to that, and so
 * is a `wait` of `Infinity`. A `maximumWait` of `Infinity` is no limit.
 *
 * @throws {@link RangeError} When `wait` is not a number of at least 0, or `maximumWait` is not a number of at least `wait`.
 * @throws From `flush`, the first error a run threw, after every run was made.
 * @example
 * const save = debounceByKey({
 *     run: (id: number, text: string) => `${id}:${text}`,
 *     getKey: (id) => id,
 *     wait: 500,
 * });
 * save(1, "a");
 * save(2, "b");
 * save(1, "c");
 * save.flush() // ["1:c", "2:b"]
 */
export function debounceByKey<Run extends AnyFunctionType, Key>({
    run,
    getKey,
    wait,
    maximumWait = Number.POSITIVE_INFINITY,
}: DebounceByKeyArgumentsType<Run, Key>): DebouncedByKeyType<
    ThisParameterType<Run>,
    Parameters<Run>,
    ReturnType<Run>,
    Key
> {
    assertWait({ functionName: "debounceByKey", name: "wait", value: wait });
    assertWait(
        {
            functionName: "debounceByKey",
            name: "maximumWait",
            value: maximumWait,
        },
        wait,
    );

    type This = ThisParameterType<Run>;
    type Arguments = Parameters<Run>;
    type Result = ReturnType<Run>;
    const call = run as unknown as (
        this: This,
        ...arguments_: Arguments
    ) => Result;
    const waiting = new Map<Key, RateLimitedType<This, Arguments, Result>>();

    /** Makes the timer of a key, which forgets the key before it runs. */
    function createTimer(key: Key): RateLimitedType<This, Arguments, Result> {
        const timer = createDebounced({
            run: function (this: This, ...arguments_: Arguments): Result {
                // A run at `maximumWait` leaves the `wait` timer of the key,
                // which nothing could end once the key is forgotten.
                waiting.get(key)?.cancel();
                waiting.delete(key);

                return call.apply(this, arguments_);
            },
            wait,
            isLeading: false,
            isTrailing: true,
            maximumWait,
        });
        waiting.set(key, timer);

        return timer;
    }

    /** Lists the timers of the given key, or of every key. */
    function listTimers(
        keys: [] | [key: Key],
    ): RateLimitedType<This, Arguments, Result>[] {
        if (keys.length === 0) return [...waiting.values()];

        const timer = waiting.get(keys[0]);

        return timer === undefined ? [] : [timer];
    }

    /** Passes the call to the timer of its key. */
    function debounced(this: This, ...arguments_: Arguments): void {
        const key = getKey.apply(this, arguments_);
        const timer = waiting.get(key) ?? createTimer(key);
        timer.apply(this, arguments_);
    }

    return Object.assign(debounced, {
        cancel: (...keys: [] | [key: Key]): void => {
            for (const timer of listTimers(keys)) timer.cancel();
            if (keys.length === 0) waiting.clear();
            else waiting.delete(keys[0]);
        },
        flush: (...keys: [] | [key: Key]): Result[] => {
            const results: Result[] = [];
            let failure: { error: unknown } | undefined;
            for (const timer of listTimers(keys)) {
                // A run before it may have cancelled this one.
                if (!timer.isPending()) continue;
                try {
                    results.push(timer.flush() as Result);
                } catch (error) {
                    failure ??= { error };
                }
            }

            if (failure !== undefined) throw failure.error;

            return results;
        },
        isPending: (...keys: [] | [key: Key]): boolean =>
            keys.length === 0 ? waiting.size > 0 : waiting.has(keys[0]),
    });
}
