import type { LocaleType } from "../types/locale.type.js";

export type IncludesAllArgumentsType = {
    /** Text to test. */
    text: string;
    /**
     * Strings that must all occur. An empty list returns `true`.
     */
    searches: readonly string[];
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
