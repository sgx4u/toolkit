import type { StringUnitType } from "../types/string-unit.type.js";

/** Arguments of {@link getLevenshteinDistance}. */
export type GetLevenshteinDistanceArgumentsType = {
    /** The first text. */
    first: string;
    /** The second text. */
    second: string;
    /**
     * The unit each insertion, deletion or substitution counts.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
