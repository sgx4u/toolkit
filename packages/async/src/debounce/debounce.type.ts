import type { AnyFunctionType } from "../types/any-function.type.js";

export type DebounceArgumentsType<Run extends AnyFunctionType> = {
    /** The function to delay. It gets the arguments of the newest call. */
    run: Run;
    /**
     * How many milliseconds without a call must pass before `run` runs. 0 or
     * more.
     */
    wait: number;
    /**
     * Runs at once on the first call, before the quiet time starts.
     *
     * @defaultValue false
     */
    leading?: boolean;
    /**
     * Runs after the quiet time. It must stay `true` when `leading` is off.
     *
     * @defaultValue true
     */
    trailing?: boolean;
    /**
     * The most milliseconds calls that do not stop can hold back a run. At
     * least `wait`.
     *
     * @defaultValue no limit
     */
    maximumWait?: number;
};
