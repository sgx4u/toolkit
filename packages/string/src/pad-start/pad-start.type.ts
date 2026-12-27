import type { PaddingUnitType } from "../types/string-unit.type.js";

export type PadStartArgumentsType = {
    /** The text to pad. */
    text: string;
    /** The length to reach, in the chosen unit. */
    maximumLength: number;
    /**
     * Text to repeat. An empty string leaves `text` unchanged.
     *
     * @defaultValue `" "`
     */
    padString?: string;
    /**
     * The unit used to measure the text.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: PaddingUnitType;
};
