import type { LocaleType } from "../types/locale.type.js";
import type { StringUnitType } from "../types/string-unit.type.js";

export type StartsWithArgumentsType = {
    /** Text to test. */
    text: string;
    /** Text to find at `position`. An empty search matches. */
    search: string;
    /**
     * Start index in `unit`. `NaN` and a negative position are `0`. A
     * fraction is cut. A position past the end is the end.
     *
     * @defaultValue 0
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
