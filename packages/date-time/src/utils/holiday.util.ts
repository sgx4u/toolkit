import type { ConfiguredHolidayType } from "../types/configured-holiday.type.js";
import type {
    HolidayType,
    HolidayRuleType,
    ObservancePolicyType,
} from "../types/holiday.type.js";
import type { CalendarDateType, WeekdayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { getEasterSunday } from "../get-easter-sunday/get-easter-sunday.js";
import {
    addGregorianDays,
    ISOWeekdayNumber,
    UTCEpochMilliseconds,
} from "./gregorian.util.js";
import { formatCalendarText } from "./iso.util.js";

const defaultWeekend: readonly WeekdayType[] = [6, 7];

/**
 * Holiday rules expanded to `{ date, name }` for `createDateTime`.
 *
 * `date` is the observed calendar day, as `YYYY-MM-DD`.
 *
 * @returns The list, or `undefined` when `year` is not an integer.
 */
export function configuredHolidaysInYear({
    year,
    rules,
}: {
    year: number;
    rules: readonly HolidayRuleType[];
}): ConfiguredHolidayType[] | undefined {
    if (typeof year !== "number" || !Number.isInteger(year)) return undefined;

    return holidaysInYear({ year, rules }).map((holiday) => ({
        date: formatCalendarText({
            year: holiday.observedDate.year,
            month: holiday.observedDate.month,
            day: holiday.observedDate.day,
        }),
        name: holiday.name,
    }));
}

/**
 * Holidays produced by a list of rules in one year, sorted by observed date.
 *
 * A year missing from a `"year-table"` rule produces nothing for that rule.
 * When an observed day lands on another holiday, it moves forward to the
 * next free day. Policies other than `"none"` also skip weekend days while
 * moving.
 *
 * @param weekendDays - Days treated as the weekend while observing.
 */
export function holidaysInYear({
    year,
    rules,
    weekendDays = defaultWeekend,
}: {
    year: number;
    rules: readonly HolidayRuleType[];
    weekendDays?: readonly WeekdayType[] | undefined;
}): HolidayType[] {
    const placed: HolidayType[] = [];
    const taken = new Set<string>();
    for (const rule of rules) {
        if (!ruleIsActive({ rule, year })) {
            continue;
        }

        for (const date of datesForRule({ rule, year })) {
            const policy = rule.observed ?? "none";
            let observed = observeDate({ date, policy, weekendDays });
            if (policy !== "none") {
                while (
                    taken.has(dateKey(observed)) ||
                    isWeekend({ date: observed, weekendDays })
                ) {
                    observed = addGregorianDays({
                        year: observed.year,
                        month: observed.month,
                        day: observed.day,
                        dayCount: 1,
                    });
                }
            }

            taken.add(dateKey(observed));
            placed.push({
                name: rule.name,
                type: rule.type ?? "public",
                date,
                observedDate: observed,
            });
        }
    }

    placed.sort((first, second) => {
        const byDate = dateKey(first.observedDate).localeCompare(
            dateKey(second.observedDate),
        );

        return byDate === 0 ? first.name.localeCompare(second.name) : byDate;
    });
    return placed;
}

function ruleIsActive({
    rule,
    year,
}: {
    rule: HolidayRuleType;
    year: number;
}): boolean {
    if (rule.activeFromYear !== undefined && year < rule.activeFromYear) {
        return false;
    }

    if (rule.activeUntilYear !== undefined && year > rule.activeUntilYear) {
        return false;
    }

    return true;
}

/** @returns Every date the rule produces. A missing year table returns none. */
function datesForRule({
    rule,
    year,
}: {
    rule: HolidayRuleType;
    year: number;
}): CalendarDateType[] {
    const ruleDate = rule.date;
    if (ruleDate.kind === "fixed") {
        return [{ year, month: ruleDate.month, day: ruleDate.day }];
    }

    if (ruleDate.kind === "nth-weekday") {
        const date = nthWeekday({
            year,
            month: ruleDate.month,
            weekday: ruleDate.weekday,
            occurrence: ruleDate.occurrence,
        });

        return date === undefined ? [] : [date];
    }

    if (ruleDate.kind === "easter-offset") {
        const easter = getEasterSunday({
            year,
            tradition: ruleDate.tradition ?? "western",
        });
        if (easter === undefined) return [];

        return [
            addGregorianDays({
                year: easter.year,
                month: easter.month,
                day: easter.day,
                dayCount: ruleDate.days,
            }),
        ];
    }

    if (ruleDate.kind === "year-table") {
        const published = ruleDate.dates[year];
        return published === undefined ? [] : [published];
    }

    return intlCalendarDates({
        year,
        calendar: ruleDate.calendar,
        month: ruleDate.month,
        day: ruleDate.day,
    });
}

/**
 * Moves a holiday off a weekend according to a policy.
 *
 * @param weekendDays - Days treated as the weekend.
 * @returns The substitute date. `"none"` returns `date`.
 */
export function observeDate({
    date,
    policy,
    weekendDays = defaultWeekend,
}: {
    date: CalendarDateType;
    policy: ObservancePolicyType;
    weekendDays?: readonly WeekdayType[] | undefined;
}): CalendarDateType {
    if (policy === "none" || !isWeekend({ date, weekendDays })) return date;
    if (policy === "nearest-weekday") {
        const weekday = ISOWeekdayNumber({
            year: date.year,
            month: date.month,
            day: date.day,
        });
        const preferred = weekday === 7 ? 1 : -1;
        for (let distance = 1; distance <= 6; distance += 1) {
            for (const direction of [preferred, -preferred]) {
                const candidate = addGregorianDays({
                    year: date.year,
                    month: date.month,
                    day: date.day,
                    dayCount: direction * distance,
                });
                if (!isWeekend({ date: candidate, weekendDays })) {
                    return candidate;
                }
            }
        }

        return addGregorianDays({
            year: date.year,
            month: date.month,
            day: date.day,
            dayCount: preferred,
        });
    }

    if (policy === "next-monday") {
        const weekday = ISOWeekdayNumber({
            year: date.year,
            month: date.month,
            day: date.day,
        });
        const daysUntilMonday = weekday === 7 ? 1 : 8 - weekday;

        return addGregorianDays({
            year: date.year,
            month: date.month,
            day: date.day,
            dayCount: daysUntilMonday,
        });
    }

    let cursor = date;
    do {
        cursor = addGregorianDays({
            year: cursor.year,
            month: cursor.month,
            day: cursor.day,
            dayCount: 1,
        });
    } while (isWeekend({ date: cursor, weekendDays }));
    return cursor;
}

function dateKey(date: CalendarDateType): string {
    return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

/** @param weekendDays - Days treated as the weekend. */
function isWeekend({
    date,
    weekendDays,
}: {
    date: CalendarDateType;
    weekendDays: readonly WeekdayType[];
}): boolean {
    return weekendDays.includes(
        ISOWeekdayNumber({ year: date.year, month: date.month, day: date.day }),
    );
}

/**
 * @param month - The month, from 1.
 * @param weekday - The ISO weekday.
 * @param occurrence - 1 through 5, or -1 through -5.
 * @returns The date, or `undefined` when it does not exist.
 */
function nthWeekday({
    year,
    month,
    weekday,
    occurrence,
}: {
    year: number;
    month: number;
    weekday: WeekdayType;
    occurrence: number;
}): CalendarDateType | undefined {
    const firstWeekday = ISOWeekdayNumber({ year, month, day: 1 });
    const firstOffset = (weekday - firstWeekday + 7) % 7;
    const index = occurrence > 0 ? occurrence - 1 : undefined;
    if (index !== undefined) {
        const day = 1 + firstOffset + index * 7;
        const probe = addGregorianDays({
            year,
            month,
            day: 1,
            dayCount: day - 1,
        });

        return probe.month === month ? probe : undefined;
    }

    const lastDay = addGregorianDays({
        year,
        month: month + 1,
        day: 1,
        dayCount: -1,
    });
    const lastWeekday = ISOWeekdayNumber({
        year: lastDay.year,
        month: lastDay.month,
        day: lastDay.day,
    });
    const back = (lastWeekday - weekday + 7) % 7;
    const fromEnd = -occurrence - 1;
    const candidate = addGregorianDays({
        year: lastDay.year,
        month: lastDay.month,
        day: lastDay.day,
        dayCount: -(back + fromEnd * 7),
    });
    return candidate.month === month && candidate.year === year
        ? candidate
        : undefined;
}

/** Gregorian dates whose Intl calendar fields match a month and day. */
function intlCalendarDates({
    year,
    calendar,
    month,
    day,
}: {
    year: number;
    calendar: string;
    month: number;
    day: number;
}): CalendarDateType[] {
    const formatter = new Intl.DateTimeFormat("en-US-u-ca-" + calendar, {
        timeZone: "UTC",
        year: "numeric",
        month: "numeric",
        day: "numeric",
    });
    const matches: CalendarDateType[] = [];
    let cursor = UTCEpochMilliseconds({
        year,
        monthIndex: 0,
        day: 1,
        hour: 0,
        minute: 0,
        second: 0,
        millisecond: 0,
    });
    const end = UTCEpochMilliseconds({
        year: year + 1,
        monthIndex: 0,
        day: 1,
        hour: 0,
        minute: 0,
        second: 0,
        millisecond: 0,
    });
    while (cursor < end) {
        const parts = formatter.formatToParts(new Date(cursor));
        const monthValue = Number(
            parts.find((part) => part.type === "month")?.value,
        );
        const dayValue = Number(
            parts.find((part) => part.type === "day")?.value,
        );
        if (monthValue === month && dayValue === day) {
            const date = new Date(cursor);
            matches.push({
                year: date.getUTCFullYear(),
                month: date.getUTCMonth() + 1,
                day: date.getUTCDate(),
            });
        }
        cursor += MILLISECONDS_PER_DAY;
    }

    return matches;
}
