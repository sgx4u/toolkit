import type { LocaleType } from "../types/locale.type.js";

export type HighlightMatchesArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * The text to wrap, or a list of texts. At one place the longest one
     * wins. An empty query wraps nothing.
     *
     * @defaultValue `""`
     */
    query?: string | readonly string[];
    /**
     * Ignore case and keep accents.
     *
     * @defaultValue true
     */
    ignoreCase?: boolean;
    /**
     * Locale used when `ignoreCase` is true. A malformed tag is ignored.
     *
     * @defaultValue locale-independent rules
     */
    locale?: LocaleType;
    /**
     * When `true`, `&`, `<`, `>`, `"` and `'` in the source become entities.
     *
     * @defaultValue true
     */
    escapeValue?: boolean;
    /**
     * Text inserted before each match.
     *
     * @defaultValue `"<mark>"`
     */
    prefix?: string;
    /**
     * Text inserted after each match.
     *
     * @defaultValue `"</mark>"`
     */
    suffix?: string;
};
