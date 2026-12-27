import type { LocaleType } from "../types/locale.type.js";
import type { StringUnitType } from "../types/string-unit.type.js";

export type LastIndexOfMatchArgumentsType = {
    /** Text to search. */
    text: string;
    /** Text to find. An empty search matches at `fromIndex`. */
    search: string;
    /**
     * Highest start index in `unit` to accept. `NaN` and a negative index
     * are `0`. A fraction is cut. An index past the end is the length.
     *
     * @defaultValue the length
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
