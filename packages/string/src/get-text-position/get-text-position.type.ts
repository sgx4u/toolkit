import type { StringUnitType } from "../types/string-unit.type.js";

export type GetTextPositionArgumentsType = {
    /** The whole text. */
    text: string;
    /** A code-unit index in the text. It is clamped to the text. */
    index: number;
    /**
     * The unit the column counts.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};

/** A place in a text. */
export type TextPositionType = {
    /** The number of the line, from 1. */
    line: number;
    /** The place on the line, from 1. */
    column: number;
};
