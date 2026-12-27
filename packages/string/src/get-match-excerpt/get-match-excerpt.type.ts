import type { LocaleType } from "../types/locale.type.js";

export type GetMatchExcerptArgumentsType = {
    /** The text to take the excerpt from. */
    text: string;
    /** The text to look for, or a list of texts, such as the search words. */
    query: string | readonly string[];
    /**
     * Maximum graphemes in the result, including the omissions.
     *
     * @defaultValue 140
     */
    maximumLength?: number;
    /**
     * Text put on each side that is cut.
     *
     * @defaultValue `"\u2026"`
     */
    omission?: string;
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
};
