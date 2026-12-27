export type InterpolateLinearArgumentsType = {
    /** The value at amount 0. */
    start: number;
    /** The value at amount 1. */
    end: number;
    /** How far from `start` to `end`; below 0 or above 1 goes past them. */
    amount: number;
};
