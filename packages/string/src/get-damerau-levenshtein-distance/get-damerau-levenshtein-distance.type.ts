import type { StringUnitType } from "../types/string-unit.type.js";

/** Arguments of {@link getDamerauLevenshteinDistance}. */
export type GetDamerauLevenshteinDistanceArgumentsType = {
    /** The first text. */
    first: string;
    /** The second text. */
    second: string;
    /**
     * The unit each edit counts.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
