import type { LocaleType } from "../types/locale.type.js";
import type { StringUnitType } from "../types/string-unit.type.js";

export type EndsWithArgumentsType = {
    /** Text to test. */
    text: string;
    /** Text to find at the end index. An empty search matches. */
    search: string;
    /**
     * End index in `unit`, like `String.prototype.endsWith`. `NaN` and a
     * negative position are `0`. A fraction is cut. A position past the end
     * is the end.
     *
     * @defaultValue the length
     */
    position?: number;
    /**
     * The unit `position` counts in.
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
