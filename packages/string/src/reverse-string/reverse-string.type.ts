import type { StringUnitType } from "../types/string-unit.type.js";

export type ReverseStringArgumentsType = {
    /** The text to reverse. */
    text: string;
    /**
     * The unit that is reversed.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
