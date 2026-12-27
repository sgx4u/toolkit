import type { StringUnitType } from "../types/string-unit.type.js";

export type SliceStringArgumentsType = {
    /** The text to slice. */
    text: string;
    /**
     * Start index in `unit`. A negative index counts from the end.
     *
     * @defaultValue 0
     */
    start?: number;
    /**
     * Exclusive end index. Omit to keep the tail. A negative index counts
     * from the end.
     *
     * @defaultValue the length
     */
    end?: number;
    /**
     * The unit the indexes count.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
