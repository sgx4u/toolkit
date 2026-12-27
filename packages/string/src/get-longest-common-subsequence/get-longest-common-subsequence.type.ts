import type { StringUnitType } from "../types/string-unit.type.js";

/** The subsequence does not have to be contiguous. */
export type GetLongestCommonSubsequenceArgumentsType = {
    /** The first text. */
    first: string;
    /** The second text. */
    second: string;
    /**
     * The unit the subsequence is built from.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
