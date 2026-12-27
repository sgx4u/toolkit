import type { StringUnitType } from "../types/string-unit.type.js";

export type DropLastArgumentsType = {
    /** The text to read. */
    text: string;
    /** How many units to remove from the end. */
    count: number;
    /**
     * The unit `count` measures.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
