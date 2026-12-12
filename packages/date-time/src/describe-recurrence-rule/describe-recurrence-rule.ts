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
 * Every part of the rule is written: the interval, months, weeks, days,
 * weekdays with their numbers, hours, minutes, seconds, set positions, week
 * start, count or end, and the extra and excluded dates. The text ends with
 * the start date and time and the zone, and every date is written in that zone.
 *
 * @returns The text, or `undefined` when `rule` does not follow RFC 5545.
 * @throws {@link TypeError} When `rule` is not an object.
 * @throws {@link RangeError} When the rule's `timeZone` is not usable.
 * @example
 * describeRecurrenceRule({
 *   start: new Date("2026-11-26T09:00:00Z"),
 *   frequency: "weekly",
 *   interval: 2,
 *   byWeekday: [{ weekday: 1 }, { weekday: 5 }],
 * }); // "Every 2 weeks on Monday and Friday, starting 2026-11-26 09:00 in UTC"
 */
export function describeRecurrenceRule(
    rule: RecurrenceRuleType,
): string | undefined {
    const valid = readRecurrenceRule({
        rule,
        functionName: "describeRecurrenceRule",
    });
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

/** @returns The date and time of an instant in a zone, such as `2026-01-05 09:00`. */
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

/**
 * @param text - Writes the joined items. Its second argument is `s` when
 * there is more than one item.
 * @returns One phrase, or none when there are no items.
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
