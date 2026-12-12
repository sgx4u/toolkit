import type { findDatesInText } from "../find-dates-in-text/find-dates-in-text.js";
import type { parseNaturalDate } from "../parse-natural-date/parse-natural-date.js";
import type { parseNaturalDateRange } from "../parse-natural-date-range/parse-natural-date-range.js";
import type {
    BoundFunctionsType,
    DateTimeConfigType,
} from "../types/date-time-config.type.js";

/** English date functions with one config's defaults already applied. */
export type NaturalLanguageInstanceType<Config extends DateTimeConfigType> =
    BoundFunctionsType<
        {
            findDatesInText: typeof findDatesInText;
            parseNaturalDate: typeof parseNaturalDate;
            parseNaturalDateRange: typeof parseNaturalDateRange;
        },
        Config
    >;
