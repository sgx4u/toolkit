import type { LocaleType } from "../types/locale.type.js";

/** One run of the original text, marked as a match or not. */
export type SplitByMatchesPartType = {
    /** The text of the run, taken from the input. */
    text: string;
    /** Whether this run is a match of `query`. */
    isMatch: boolean;
};

export type SplitByMatchesArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * The text to find, or a list of texts. At one place the longest match
     * wins, and matches never overlap. An empty query, or a list of empty
     * queries, matches nothing.
     */
    query: string | readonly string[];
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
