import type { LocaleType } from "../types/locale.type.js";

/**
 * Search and replacement pairs, or a record of search to replacement.
 *
 * An empty search is ignored. When the same search appears more than once,
 * or two searches differ only by an ignored case, the last one is used.
 */
export type ReplaceManyPairsType =
    readonly (readonly [string, string])[] | Readonly<Record<string, string>>;

export type ReplaceManyArgumentsType = {
    /** Text to edit. */
    text: string;
    /** The searches and the text that replaces each one. */
    replacements: ReplaceManyPairsType;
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
