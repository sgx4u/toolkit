import type { AnyFunctionType } from "../types/any-function.type.js";

export type ThrottleArgumentsType<Run extends AnyFunctionType> = {
    /** The function to limit. A delayed run gets the newest arguments. */
    run: Run;
    /** The milliseconds between two runs, at least. 0 or more. */
    interval: number;
    /**
     * Runs at once on a call that no other run holds back.
     *
     * @defaultValue true
     */
    leading?: boolean;
    /**
     * Runs the newest call at the end of the interval. It must stay `true` when
     * `leading` is off.
     *
     * @defaultValue true
     */
    trailing?: boolean;
};
