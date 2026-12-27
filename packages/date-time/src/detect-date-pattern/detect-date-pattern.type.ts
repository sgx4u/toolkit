import type {
    LocaleOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";

export type DetectDatePatternArgumentsType = TimeZoneOptionsType &
    LocaleOptionsType & {
        /** The texts to read, such as a column of dates. Blank texts are skipped. */
        texts: readonly string[];
    };
