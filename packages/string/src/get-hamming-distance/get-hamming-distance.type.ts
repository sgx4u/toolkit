import type { StringUnitType } from "../types/string-unit.type.js";

/**
 * The distance is undefined when the two texts have different lengths
 * in `unit`.
 */
export type GetHammingDistanceArgumentsType = {
    /** The first text. */
    first: string;
    /** The second text. */
    second: string;
    /**
     * The unit each position counts.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
