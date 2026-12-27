import type { StringUnitType } from "../types/string-unit.type.js";

export type ReplaceRangeArgumentsType = {
    /** The text to edit. */
    text: string;
    /** Start index in `unit`. A negative index counts from the end. */
    start: number;
    /**
     * Exclusive end index. A negative index counts from the end. When
     * `start` is after `end`, the text is returned unchanged.
     */
    end: number;
    /** Text that replaces the range. */
    replacement: string;
    /**
     * The unit the indexes count.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
