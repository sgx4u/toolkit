import type { StringUnitType } from "../types/string-unit.type.js";

export type AtStringArgumentsType = {
    /** The text to index. */
    text: string;
    /**
     * The index of the unit to return. A negative index counts from the
     * end.
     */
    index: number;
    /**
     * The unit the index counts.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
