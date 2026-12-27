import type { RoundingModeType } from "../types/rounding-mode.type.js";

export type RoundToIncrementArgumentsType = {
    /** The number to round. */
    value: number;
    /** The step to round to a multiple of, above 0. */
    increment: number;
    /**
     * How a value between two steps is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
