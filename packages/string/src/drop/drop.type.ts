import type { StringUnitType } from "../types/string-unit.type.js";

export type DropArgumentsType = {
    /** The text to read. */
    text: string;
    /** How many units to remove from the start. */
    count: number;
    /**
     * The unit `count` measures.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
