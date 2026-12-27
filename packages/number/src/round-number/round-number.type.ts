import type { RoundingModeType } from "../types/rounding-mode.type.js";

export type RoundNumberArgumentsType = {
    /** The number to round. */
    value: number;
    /**
     * Decimal places to keep, a whole number from -400 to 400. A negative one
     * rounds to tens, hundreds and so on.
     *
     * @defaultValue `0`
     */
    precision?: number;
    /**
     * How a value between two steps is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
