import type { PaddingUnitType } from "../types/string-unit.type.js";

export type PadArgumentsType = {
    /** The text to pad. */
    text: string;
    /** The length to reach, in `unit`. */
    maximumLength: number;
    /**
     * Text to repeat. An empty string leaves `text` unchanged.
     *
     * @defaultValue `" "`
     */
    padString?: string;
    /**
     * Where the original text sits.
     *
     * @defaultValue `"center"`
     */
    align?: "start" | "end" | "center";
    /**
     * The unit of `maximumLength`.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: PaddingUnitType;
};
