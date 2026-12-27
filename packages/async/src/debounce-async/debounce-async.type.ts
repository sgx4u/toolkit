import type { AnyFunctionType } from "../types/any-function.type.js";

export type DebounceAsyncArgumentsType<Run extends AnyFunctionType> = {
    /** The async function to delay. It gets the arguments of the newest call. */
    run: Run;
    /**
     * How many milliseconds without a call must pass before `run` runs. 0 or
     * more.
     */
    wait: number;
    /**
     * The most milliseconds calls that do not stop can hold back a run. At
     * least `wait`.
     *
     * @defaultValue no limit
     */
    maximumWait?: number;
};

/**
 * The async function itself, typed as given, with the methods that control the
 * run that waits. A call settles as the run that serves it does.
 */
export type DebouncedAsyncType<Run extends AnyFunctionType> = Run & {
    /** Drops the run that waits and rejects its callers with an `AbortError`. */
    cancel: () => void;
    /**
     * Runs the waiting call at once, and gives the promise of its callers, or
     * `undefined` when nothing waits.
     */
    flush: () => ReturnType<Run> | undefined;
    /** Says whether a run is waiting. A run that has started is not. */
    isPending: () => boolean;
};
