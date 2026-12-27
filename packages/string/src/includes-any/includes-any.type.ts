import type { LocaleType } from "../types/locale.type.js";

export type IncludesAnyArgumentsType = {
    /** Text to test. */
    text: string;
    /**
     * Strings to try. An empty list returns `false`.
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
