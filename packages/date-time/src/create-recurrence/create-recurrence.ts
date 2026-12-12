import { describeRecurrenceRule } from "../describe-recurrence-rule/describe-recurrence-rule.js";
import { formatRecurrenceRule } from "../format-recurrence-rule/format-recurrence-rule.js";
import { getNextRecurrenceOccurrence } from "../get-next-recurrence-occurrence/get-next-recurrence-occurrence.js";
import { getPreviousRecurrenceOccurrence } from "../get-previous-recurrence-occurrence/get-previous-recurrence-occurrence.js";
import { isValidRecurrenceRule } from "../is-valid-recurrence-rule/is-valid-recurrence-rule.js";
import { listRecurrenceOccurrences } from "../list-recurrence-occurrences/list-recurrence-occurrences.js";
import { parseRecurrenceRule } from "../parse-recurrence-rule/parse-recurrence-rule.js";
import type { DateTimeConfigType } from "../types/date-time-config.type.js";
import {
    bindDateTimeConfig,
    freezeDateTimeConfig,
} from "../utils/config.util.js";
import type { RecurrenceInstanceType } from "./create-recurrence.type.js";

/**
 * Builds recurrence functions with the same config as `createDateTime`.
 *
 * Only `now` is read. A rule holds its own `timeZone` and `weekStart`.
 *
 * @param config - Defaults for every call. Omit it to keep the built-in defaults.
 * @throws {@link TypeError} When a config field has the wrong type.
 * @throws {@link RangeError} When a zone, locale, weekday, or other setting is unusable.
 * @example
 * const recurrence = createRecurrence({
 *   now: () => new Date("2026-11-27T12:00:00Z"),
 * });
 * recurrence.getNextRecurrenceOccurrence({
 *   rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
 * })?.toISOString(); // "2026-11-28T09:00:00.000Z"
 */
export function createRecurrence<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): RecurrenceInstanceType<Config> {
    const frozen = freezeDateTimeConfig({
        config,
        functionName: "createRecurrence",
    });
    return {
        describeRecurrenceRule,
        formatRecurrenceRule,
        isValidRecurrenceRule,
        parseRecurrenceRule,
        ...bindDateTimeConfig({
            config: frozen,
            functions: {
                getNextRecurrenceOccurrence,
                getPreviousRecurrenceOccurrence,
                listRecurrenceOccurrences,
            },
        }),
    } as RecurrenceInstanceType<Config>;
}
