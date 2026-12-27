import type { StringUnitType } from "../types/string-unit.type.js";

export type TakeLastArgumentsType = {
    /** The text to read. */
    text: string;
    /** How many units to keep from the end. */
    count: number;
    /**
     * The unit `count` measures.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
