import type { LocaleType } from "../types/locale.type.js";

export type IncludesArgumentsType = {
    /** Text to test. */
    text: string;
    /** Literal substring to find. An empty search matches. */
    search: string;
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
