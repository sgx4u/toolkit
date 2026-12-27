import type { StringUnitType } from "../types/string-unit.type.js";

/** `length` is required, so the call is one object. */
export type SplitByLengthArgumentsType = {
    /** The text to cut into pieces. */
    text: string;
    /**
     * How many units each piece contains. A length of `0` after clamping
     * gives an empty array. The last piece may be shorter.
     */
    length: number;
    /**
     * The unit each piece is measured in.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
