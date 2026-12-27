import type { StringUnitType } from "../types/string-unit.type.js";

export type GetStringLengthArgumentsType = {
    /** The text to count. */
    text: string;
    /**
     * The unit to count.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
