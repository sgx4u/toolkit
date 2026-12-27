import type { LocaleType } from "../types/locale.type.js";

export type CountOccurrencesArgumentsType = {
    /** Text to scan. */
    text: string;
    /** Text to count. An empty search returns `0`. */
    search: string;
    /**
     * When `true`, the next search starts one code unit after the start of the
     * match.
     *
     * @defaultValue false
     */
    overlap?: boolean;
    /**
     * Ignore case and keep accents.
     *
     * @defaultValue false
     */
    ignoreCase?: boolean;
    /**
     * Locale used when `ignoreCase` is true. A malformed tag is ignored.
     *
     * @defaultValue locale-independent rules
     */
    locale?: LocaleType;
};
