import type { StringUnitType } from "../types/string-unit.type.js";

export type TakeArgumentsType = {
    /** The text to read. */
    text: string;
    /** How many units to keep from the start. */
    count: number;
    /**
     * The unit `count` measures.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
