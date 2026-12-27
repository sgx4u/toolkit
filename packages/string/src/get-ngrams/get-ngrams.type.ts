import type { StringUnitType } from "../types/string-unit.type.js";

/** A bare string uses size `2` and graphemes. */
export type GetNgramsArgumentsType = {
    /** The text to slice into overlapping groups. */
    text: string;
    /**
     * How many units each group contains. A size of `0` after clamping, or
     * a size longer than the text, gives an empty array.
     *
     * @defaultValue 2
     */
    size?: number;
    /**
     * The unit each group is built from.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
