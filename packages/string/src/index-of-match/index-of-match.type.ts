import type { LocaleType } from "../types/locale.type.js";
import type { StringUnitType } from "../types/string-unit.type.js";

export type IndexOfMatchArgumentsType = {
    /** Text to search. */
    text: string;
    /** Text to find. An empty search matches at `fromIndex`. */
    search: string;
    /**
     * Start index in `unit`. `NaN` and a negative index are `0`. A fraction
     * is cut. An index past the end is the length.
     *
     * @defaultValue 0
     */
    fromIndex?: number;
    /**
     * The unit the result and `fromIndex` count in.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
    /**
     * Ignore case and keep accents.
     *
     * @defaultValue false
     */
    ignoreCase?: boolean;
    /**
     * Locale for the case fold. A malformed tag is ignored.
     *
     * @defaultValue locale-independent rules
     */
    locale?: LocaleType;
};
