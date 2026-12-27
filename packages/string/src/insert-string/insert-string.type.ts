import type { StringUnitType } from "../types/string-unit.type.js";

export type InsertStringArgumentsType = {
    /** The text to edit. */
    text: string;
    /**
     * Unit index. The length appends. Out of range is clamped. A negative
     * index counts from the end.
     */
    index: number;
    /** Text to insert. */
    insertion: string;
    /**
     * The unit `index` counts.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
