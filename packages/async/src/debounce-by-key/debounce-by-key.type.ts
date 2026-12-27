import type { AnyFunctionType } from "../types/any-function.type.js";

export type DebounceByKeyArgumentsType<Run extends AnyFunctionType, Key> = {
    /** The function to delay. It gets the arguments of the newest call of a key. */
    run: Run;
    /**
     * Gives the key of a call. Calls with the same key share one timer. Keys
     * are compared as the keys of a `Map`.
     */
    getKey: (
        this: ThisParameterType<Run>,
        ...arguments_: Parameters<Run>
    ) => Key;
    /**
     * How many milliseconds without a call of a key must pass before it runs. 0
     * or more.
     */
    wait: number;
    /**
     * The most milliseconds calls of a key that do not stop can hold back its
     * run. At least `wait`.
     *
     * @defaultValue no limit
     */
    maximumWait?: number;
};

/** A function with a debounce timer for each key. */
export type DebouncedByKeyType<
    This,
    Arguments extends unknown[],
    Result,
    Key,
> = {
    /** Asks for a run for the key of these arguments. */
    (this: This, ...arguments_: Arguments): void;
    /** Drops the waiting run of a key, or of every key when none is given. */
    cancel: (...keys: [] | [key: Key]) => void;
    /**
     * Runs the waiting run of a key, or of every key when none is given, and
     * gives what the runs returned. When a run throws, the others are still
     * made, and then the first error is thrown.
     */
    flush: (...keys: [] | [key: Key]) => Result[];
    /** Says whether a run of a key, or of any key, is waiting. */
    isPending: (...keys: [] | [key: Key]) => boolean;
};
