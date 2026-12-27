import type {
    DisambiguationOptionsType,
    LocaleOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type ParseDateWithPatternArgumentsType = TimeZoneOptionsType &
    LocaleOptionsType &
    DisambiguationOptionsType & {
        /** The text to parse. */
        value: string;
        /** The CLDR-style pattern. */
        pattern: string;
        /**
         * Fields larger than the ones in the pattern come from this instant.
         * Smaller ones start at their beginning.
         *
         * @defaultValue The current time.
         */
        referenceDate?: DateInputType;
    };
