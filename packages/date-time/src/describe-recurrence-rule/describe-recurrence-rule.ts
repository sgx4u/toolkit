import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { formatOrdinal, joinWithAnd } from "../utils/description.util.js";
import {
    longMonthNames,
    longWeekdayNames,
} from "../utils/english-names.util.js";
import { readRecurrenceRule } from "../utils/recurrence.util.js";
import { readDateParts } from "../utils/time-zone.util.js";

/**
 * Describes a recurrence rule in English.
 *
 * An omitted `interval` is described as every one of the frequency. The text
 * ends with `starting` and the start date and time in the zone of the rule,
 * or UTC for a floating rule. No offset is written, so two starts in the two
 * passes of a repeated hour can read the same. `until`, `additionalDates`,
 * and `excludedDates` are written in that zone, and a `count` of 1 is `once`.
 * Every part of the rule is written, so two rules that repeat differently
 * read differently: `byMonth`, `byWeekNumber`, `byYearDay`, `byMonthDay`,
 * `byWeekday` with its numbers, `byHour`, `byMinute`, `bySecond`,
 * `bySetPosition`, a `weekStart` other than Monday, `count` or `until`, and
 * `additionalDates` and `excludedDates`. A rule that RFC 5545 does not allow,
 * including an unusable `timeZone`, gives `undefined`. Nothing throws and no
 * input is mutated.
 *
 * @returns The text, or `undefined` when `rule` does not follow RFC 5545.
 * @example
 * describeRecurrenceRule({
 *   start: new Date("2026-11-26T09:00:00Z"),
 *   frequency: "weekly",
 *   interval: 2,
 *   byWeekday: [{ weekday: 1 }, { weekday: 5 }],
 * }) // "Every 2 weeks on Monday and Friday, starting 2026-11-26 09:00 in UTC"
 * describeRecurrenceRule({
 *   start: new Date("2024-02-29T00:00:00Z"),
 *   frequency: "yearly",
 * }) // "Every year, starting 2024-02-29 00:00 in UTC"
 * describeRecurrenceRule({
 *   start: new Date("2025-12-31T00:00:00Z"),
 *   frequency: "monthly",
 *   interval: 3,
 * }) // "Every 3 months, starting 2025-12-31 00:00 in UTC"
 * describeRecurrenceRule({
 *   start: new Date("2026-11-26T09:00:00Z"),
 *   frequency: "monthly",
 *   byWeekday: [
 *     { weekday: 2, occurrence: 2 },
 *     { weekday: 5, occurrence: -1 },
 *   ],
 *   byHour: [9, 17],
 *   count: 6,
 * }) // "Every month on the 2nd Tuesday and the last Friday at hours 9 and 17, 6 times, starting 2026-11-26 09:00 in UTC"
 * @see {@link formatRecurrenceRule} Writes the same rule as RFC 5545 text.
 * @see {@link parseRecurrenceRule} Reads RFC 5545 text into a rule.
 * @see {@link listRecurrenceOccurrences} Lists the instants the rule produces.
 * @see {@link parseNaturalRecurrence} Reads a repeat phrase from English.
 */
export function describeRecurrenceRule(
    rule: RecurrenceRuleType,
): string | undefined {
    const valid = readRecurrenceRule({ rule });
    if (valid === undefined) return undefined;

    const unit =
        valid.frequency === "daily" ? "day" : valid.frequency.slice(0, -2);
    const interval = valid.interval ?? 1;
    const zone = valid.timeZone ?? "UTC";
    const clauses = [
        interval === 1 ? `Every ${unit}` : `Every ${interval} ${unit}s`,
        ...phrase(
            valid.byMonth,
            (month) => longMonthNames[month - 1] as string,
            (list) => `in ${list}`,
        ),
        ...phrase(
            valid.byWeekNumber,
            formatOrdinal,
            (list, s) => `in the ${list} week${s} of the year`,
        ),
        // Without a weekday or a day to name it, the weekday of the start applies.
        ...(valid.byWeekNumber !== undefined &&
        valid.byWeekday === undefined &&
        valid.byMonthDay === undefined &&
        valid.byYearDay === undefined
            ? [
                  `on ${longWeekdayNames[readDateParts({ epochMilliseconds: valid.start.getTime(), timeZone: zone }).weekday - 1]}`,
              ]
            : []),
        ...phrase(
            valid.byYearDay,
            formatOrdinal,
            (list, s) => `on the ${list} day${s} of the year`,
        ),
        ...phrase(
            valid.byMonthDay,
            formatOrdinal,
            (list, s) => `on the ${list} day${s} of the month`,
        ),
        ...phrase(
            valid.byWeekday,
            ({ weekday, occurrence }) => {
                const name = longWeekdayNames[weekday - 1] as string;

                return occurrence === undefined
                    ? name
                    : `the ${formatOrdinal(occurrence)} ${name}`;
            },
            (list) => `on ${list}`,
        ),
        ...phrase(valid.byHour, String, (list, s) => `at hour${s} ${list}`),
        ...phrase(valid.byMinute, String, (list, s) => `at minute${s} ${list}`),
        ...phrase(valid.bySecond, String, (list, s) => `at second${s} ${list}`),
    ];
    const notes = [
        ...phrase(
            valid.bySetPosition,
            formatOrdinal,
            (list) => `keeping the ${list} of each period`,
        ),
        ...(valid.weekStart === undefined || valid.weekStart === 1
            ? []
            : [
                  `with weeks starting on ${longWeekdayNames[valid.weekStart - 1]}`,
              ]),
        ...(valid.count === undefined
            ? []
            : [valid.count === 1 ? "once" : `${valid.count} times`]),
        ...phrase(
            valid.until && [valid.until],
            (date) => formatLocal(date, zone),
            (list) => `until ${list}`,
        ),
        ...phrase(
            valid.additionalDates,
            (date) => formatLocal(date, zone),
            (list) => `plus ${list}`,
        ),
        ...phrase(
            valid.excludedDates,
            (date) => formatLocal(date, zone),
            (list) => `except ${list}`,
        ),
        `starting ${formatLocal(valid.start, zone)} in ${zone}`,
    ];

    return [clauses.join(" "), ...notes].join(", ");
}

/**
 * One phrase, or none when there are no items. `plural` is `s` when there
 * is more than one item.
 */
function phrase<Item>(
    items: readonly Item[] | undefined,
    format: (item: Item) => string,
    text: (list: string, plural: string) => string,
): string[] {
    return items === undefined || items.length === 0
        ? []
        : [text(joinWithAnd(items.map(format)), items.length > 1 ? "s" : "")];
}

/** The date and time of an instant in a zone, such as `2026-01-05 09:00`. */
function formatLocal(date: Date, timeZone: string): string {
    const parts = readDateParts({
        epochMilliseconds: date.getTime(),
        timeZone,
    });
    const two = (value: number, width = 2): string =>
        String(value).padStart(width, "0");
    const sub =
        parts.second === 0 && parts.millisecond === 0
            ? ""
            : `:${two(parts.second)}${parts.millisecond === 0 ? "" : `.${two(parts.millisecond, 3)}`}`;

    return `${parts.year < 0 ? "-" : ""}${two(Math.abs(parts.year), 4)}-${two(parts.month)}-${two(parts.day)} ${two(parts.hour)}:${two(parts.minute)}${sub}`;
}
