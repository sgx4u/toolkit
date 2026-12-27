import type { LocaleOptionsType } from "../types/options.type.js";

export type MatchesDatePatternArgumentsType = LocaleOptionsType & {
    /** The text to test. */
    value: string;
    /** The CLDR-style pattern. */
    pattern: string;
};
