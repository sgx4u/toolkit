import { findDatesInText } from "../find-dates-in-text/find-dates-in-text.js";
import { parseNaturalDate } from "../parse-natural-date/parse-natural-date.js";
import { parseNaturalDateRange } from "../parse-natural-date-range/parse-natural-date-range.js";
import type { DateTimeConfigType } from "../types/date-time-config.type.js";
import {
    bindDateTimeConfig,
    freezeDateTimeConfig,
} from "../utils/config.util.js";
import type { NaturalLanguageInstanceType } from "./create-natural-language.type.js";

/**
 * Builds English date functions with the same config as `createDateTime`.
 *
 * @param config - Defaults for every call. Omit it to keep the built-in defaults.
 * @throws {@link TypeError} When a config field has the wrong type.
 * @throws {@link RangeError} When a zone, locale, weekday, or other setting is unusable.
 * @example
 * const english = createNaturalLanguage({ timeZone: "UTC" });
 * english.parseNaturalDate({ text: "tomorrow", now: "2026-11-26T12:00:00Z" });
 */
export function createNaturalLanguage<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): NaturalLanguageInstanceType<Config> {
    const frozen = freezeDateTimeConfig({
        config,
        functionName: "createNaturalLanguage",
    });
    return bindDateTimeConfig({
        config: frozen,
        functions: { findDatesInText, parseNaturalDate, parseNaturalDateRange },
    }) as NaturalLanguageInstanceType<Config>;
}
