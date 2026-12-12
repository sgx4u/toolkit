import type { ConfiguredHolidayType } from "../types/configured-holiday.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    HolidayType,
    HolidayRuleType,
    ObservancePolicyType,
} from "../types/holiday.type.js";
import type { CalendarDateType, WeekdayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { getEasterSunday } from "../get-easter-sunday/get-easter-sunday.js";
import { assertIntegerInRange } from "./assert.util.js";
import { readDateInput } from "./date-input.util.js";
import { parseStrictDateString } from "./date-string.util.js";
import { isDateValue } from "./date-value.util.js";
import { rangeError, typeError } from "./error.util.js";
import {
    addGregorianDays,
    daysInGregorianMonth,
    gregorianDayNumber,
    isRealGregorianDay,
    isoWeekdayNumber,
    utcEpochMilliseconds,
} from "./gregorian.util.js";
import { formatCalendarText } from "./iso.util.js";
import { readDateParts } from "./time-zone.util.js";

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
 * A holiday is listed in the year of its own date, even when the observed
 * day falls in the neighbouring year. A year missing from a `"year-table"`
 * rule produces nothing for that rule. A holiday that stays on its own date
 * is placed before the substitutes, so a substitute never takes a day that
 * another holiday owns. When a substitute day lands on a taken day, it moves
 * forward to the next free day. Policies other than `"none"` also skip
 * weekend days while moving.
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
    const staying: PlacedHolidayType[] = [];
    const moving: PlacedHolidayType[] = [];
    for (const rule of rules) {
        if (!ruleIsActive({ rule, year })) {
            continue;
        }

        const policy = rule.observed ?? "none";
        for (const date of datesForRule({ rule, year })) {
            const observedDate = observeDate({ date, policy, weekendDays });
            (dateKey(observedDate) === dateKey(date) ? staying : moving).push({
                policy,
                holiday: {
                    name: rule.name,
                    type: rule.type ?? "public",
                    date,
                    observedDate,
                },
            });
        }
    }

    const taken = new Set<string>();
    const placed: HolidayType[] = [];
    for (const { policy, holiday } of [...staying, ...moving]) {
        let observed = holiday.observedDate;
        if (policy !== "none") {
            while (
                taken.has(dateKey(observed)) ||
                isWeekend({ date: observed, weekendDays })
            ) {
                observed = addGregorianDays({ ...observed, dayCount: 1 });
            }
        }

        taken.add(dateKey(observed));
        placed.push({ ...holiday, observedDate: observed });
    }

    return placed.sort((first, second) => {
        const byDate = dateKey(first.observedDate).localeCompare(
            dateKey(second.observedDate),
        );

        return byDate === 0 ? first.name.localeCompare(second.name) : byDate;
    });
}

/** A holiday with the policy that placed it. */
type PlacedHolidayType = { policy: ObservancePolicyType; holiday: HolidayType };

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
        const date = { year, month: ruleDate.month, day: ruleDate.day };

        return isRealGregorianDay(date) ? [date] : [];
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
        const weekday = isoWeekdayNumber({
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
        const weekday = isoWeekdayNumber({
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
        isoWeekdayNumber({ year: date.year, month: date.month, day: date.day }),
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
    const firstWeekday = isoWeekdayNumber({ year, month, day: 1 });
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
    const lastWeekday = isoWeekdayNumber({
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
    let cursor = utcEpochMilliseconds({
        year,
        monthIndex: 0,
        day: 1,
        hour: 0,
        minute: 0,
        second: 0,
        millisecond: 0,
    });
    const end = utcEpochMilliseconds({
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

/** A configured holiday as a civil day in one zone. */
export type ConfiguredHolidayDayType = {
    /** The holiday's date, as the caller wrote it. */
    date: DateInputType;
    /** The civil day number, from `gregorianDayNumber`. */
    day: number;
    /** The holiday's label, when it has one. */
    name?: string;
};

/**
 * Reads a list of configured holidays as civil days in a zone.
 *
 * A date-only string is that calendar date. A date-time is the calendar
 * day it falls on in `timeZone`. The first entry for a day comes first.
 *
 * @param holidays - The caller's list. Omit it for none.
 * @param timeZone - A checked zone.
 * @param parameterPath - The list's name in an error.
 * @throws {@link TypeError} When the list is not an array, or an entry is not a date or `{ date, name? }`.
 * @throws {@link RangeError} When an entry's date is not a real date.
 */
export function readConfiguredHolidays({
    holidays,
    timeZone,
    functionName,
    parameterPath = "holidays",
}: {
    holidays: readonly (ConfiguredHolidayType | DateInputType)[] | undefined;
    timeZone: string;
    functionName: string;
    parameterPath?: string;
}): ConfiguredHolidayDayType[] {
    if (holidays === undefined) return [];
    if (!Array.isArray(holidays)) {
        throw typeError({
            functionName,
            argumentName: parameterPath,
            requirement: "an array of { date, name? }",
            value: holidays,
        });
    }

    return Array.from(holidays, (holiday: unknown, index) => {
        const path = `${parameterPath}[${String(index)}]`;
        const isDateLike =
            typeof holiday === "string" ||
            typeof holiday === "number" ||
            isDateValue(holiday);
        if (
            !isDateLike &&
            (holiday === null ||
                typeof holiday !== "object" ||
                !("date" in holiday))
        ) {
            throw typeError({
                functionName,
                argumentName: path,
                requirement: "a date or { date, name? }",
                value: holiday,
            });
        }

        const entry = isDateLike
            ? { date: holiday as DateInputType }
            : (holiday as ConfiguredHolidayType);
        if (entry.name !== undefined && typeof entry.name !== "string") {
            throw typeError({
                functionName,
                argumentName: `${path}.name`,
                requirement: "a string",
                value: entry.name,
            });
        }

        if (
            !isDateLike &&
            !isDateValue(entry.date) &&
            typeof entry.date !== "string" &&
            typeof entry.date !== "number"
        ) {
            throw typeError({
                functionName,
                argumentName: `${path}.date`,
                requirement: "a date",
                value: entry.date,
            });
        }

        const day = civilDayOf({ value: entry.date, timeZone, functionName });
        if (day === undefined) {
            throw rangeError({
                functionName,
                argumentName: isDateLike ? path : `${path}.date`,
                requirement: "a real date",
                value: entry.date,
            });
        }

        return entry.name === undefined
            ? { date: entry.date, day }
            : { date: entry.date, day, name: entry.name };
    });
}

/**
 * The civil day a holiday date names.
 *
 * A date-only string is that calendar day itself, even when `timeZone` skipped
 * it. Any other date is the calendar day it falls on in `timeZone`.
 *
 * @returns The day number, or `undefined` when the value is not a real date.
 */
function civilDayOf({
    value,
    timeZone,
    functionName,
}: {
    value: unknown;
    timeZone: string;
    functionName: string;
}): number | undefined {
    if (typeof value === "string" && dateOnlyExpression.test(value)) {
        const parsed = parseStrictDateString(value);

        return parsed === undefined ? undefined : gregorianDayNumber(parsed);
    }

    const date = readDateInput({ functionName, value, timeZone });

    return date === undefined
        ? undefined
        : gregorianDayNumber(
              readDateParts({ epochMilliseconds: date.getTime(), timeZone }),
          );
}

const dateOnlyExpression = /^(\d{4}|[+-]\d{6})-\d{2}-\d{2}$/;

/**
 * Finds the holiday that falls on a calendar date.
 *
 * A holiday is listed with its own year, but its observed day can fall in
 * the year before or after, so the neighbouring years are read as well when
 * observed days match. The year of the date comes first.
 *
 * @param holidaysOfYear - The holidays of one year, as `holidaysInYear` lists them.
 * @param matchObservedDate - Whether the observed day matches as well as the date itself.
 */
export function holidayOnDate({
    date,
    matchObservedDate,
    holidaysOfYear,
}: {
    date: CalendarDateType;
    matchObservedDate: boolean;
    holidaysOfYear: (year: number) => readonly HolidayType[];
}): HolidayType | undefined {
    const key = dateKey(date);
    const years = matchObservedDate
        ? [date.year, date.year - 1, date.year + 1]
        : [date.year];
    for (const year of years) {
        const match = holidaysOfYear(year).find(
            (holiday) =>
                dateKey(holiday.date) === key ||
                (matchObservedDate && dateKey(holiday.observedDate) === key),
        );
        if (match !== undefined) return match;
    }

    return undefined;
}

const holidayCategories = ["public", "bank", "optional", "observance"];
const observancePolicies = [
    "none",
    "nearest-weekday",
    "next-weekday",
    "next-monday",
];

/**
 * Checks a list of holiday rules.
 *
 * @param parameterPath - The list's name in an error.
 * @returns The same list.
 * @throws {@link TypeError} When the list or a rule or its date rule has the wrong shape.
 * @throws {@link RangeError} When a value is outside what the rule allows, such as 30 February.
 */
export function readHolidayRules({
    rules,
    functionName,
    parameterPath = "rules",
}: {
    rules: readonly HolidayRuleType[];
    functionName: string;
    parameterPath?: string;
}): readonly HolidayRuleType[] {
    if (!Array.isArray(rules)) {
        throw typeError({
            functionName,
            argumentName: parameterPath,
            requirement: "an array of holiday rules",
            value: rules,
        });
    }

    for (let index = 0; index < rules.length; index += 1) {
        checkRule({
            rule: rules[index] as HolidayRuleType,
            functionName,
            path: `${parameterPath}[${String(index)}]`,
        });
    }

    return rules;
}

function checkRule({
    rule,
    functionName,
    path,
}: {
    rule: HolidayRuleType;
    functionName: string;
    path: string;
}): void {
    const field = (name: string): string => `${path}.${name}`;
    if (rule === null || typeof rule !== "object") {
        throw typeError({
            functionName,
            argumentName: path,
            requirement: "a holiday rule",
            value: rule,
        });
    }

    if (typeof rule.name !== "string") {
        throw typeError({
            functionName,
            argumentName: field("name"),
            requirement: "a string",
            value: rule.name,
        });
    }

    for (const [name, allowed] of [
        ["type", holidayCategories],
        ["observed", observancePolicies],
    ] as const) {
        const value: unknown = rule[name];
        if (value !== undefined && !allowed.includes(value as string)) {
            throw rangeError({
                functionName,
                argumentName: field(name),
                requirement: `one of ${allowed.map((item) => `"${item}"`).join(", ")}`,
                value,
            });
        }
    }

    for (const name of ["activeFromYear", "activeUntilYear"] as const) {
        if (rule[name] !== undefined) {
            assertIntegerInRange({
                functionName,
                value: rule[name],
                argumentName: field(name),
                minimum: -271_820,
                maximum: 275_759,
            });
        }
    }

    checkDateRule({
        dateRule: rule.date,
        functionName,
        path: field("date"),
    });
}

function checkDateRule({
    dateRule,
    functionName,
    path,
}: {
    dateRule: HolidayRuleType["date"];
    functionName: string;
    path: string;
}): void {
    if (dateRule === null || typeof dateRule !== "object") {
        throw typeError({
            functionName,
            argumentName: path,
            requirement: "a holiday date rule",
            value: dateRule,
        });
    }

    const integer = (name: string, minimum: number, maximum: number): number =>
        assertIntegerInRange({
            functionName,
            value: (dateRule as Record<string, unknown>)[name],
            argumentName: `${path}.${name}`,
            minimum,
            maximum,
        });
    switch (dateRule.kind) {
        case "fixed": {
            const month = integer("month", 1, 12);
            integer("day", 1, daysInGregorianMonth({ year: 2024, month }));
            return;
        }
        case "nth-weekday":
            integer("month", 1, 12);
            integer("weekday", 1, 7);
            if (integer("occurrence", -5, 5) === 0) {
                throw rangeError({
                    functionName,
                    argumentName: `${path}.occurrence`,
                    requirement: "an integer from -5 to 5 that is not 0",
                    value: 0,
                });
            }
            return;
        case "easter-offset":
            integer("days", -366, 366);
            if (
                dateRule.tradition !== undefined &&
                dateRule.tradition !== "western" &&
                dateRule.tradition !== "orthodox"
            ) {
                throw rangeError({
                    functionName,
                    argumentName: `${path}.tradition`,
                    requirement: 'one of "western", "orthodox"',
                    value: dateRule.tradition,
                });
            }
            return;
        case "intl-calendar": {
            integer("month", 1, 13);
            integer("day", 1, 31);
            const calendar: unknown = dateRule.calendar;
            if (!isKnownCalendar(calendar)) {
                throw rangeError({
                    functionName,
                    argumentName: `${path}.calendar`,
                    requirement: "a calendar the runtime supports",
                    value: calendar,
                });
            }
            return;
        }
        case "year-table":
            if (dateRule.dates === null || typeof dateRule.dates !== "object") {
                throw typeError({
                    functionName,
                    argumentName: `${path}.dates`,
                    requirement: "a table of calendar dates by year",
                    value: dateRule.dates,
                });
            }
            for (const [year, date] of Object.entries(dateRule.dates)) {
                if (
                    date === null ||
                    typeof date !== "object" ||
                    ![date.year, date.month, date.day].every(
                        Number.isInteger,
                    ) ||
                    !isRealGregorianDay(date)
                ) {
                    throw rangeError({
                        functionName,
                        argumentName: `${path}.dates[${year}]`,
                        requirement: "a real calendar date",
                        value: date,
                    });
                }
            }
            return;
        default:
            throw rangeError({
                functionName,
                argumentName: `${path}.kind`,
                requirement:
                    'one of "fixed", "nth-weekday", "easter-offset", "intl-calendar", "year-table"',
                value: (dateRule as { kind?: unknown }).kind,
            });
    }
}

/** A calendar the runtime formats with, not one it quietly replaces by Gregorian. */
function isKnownCalendar(calendar: unknown): boolean {
    if (typeof calendar !== "string") return false;

    try {
        const resolved = new Intl.DateTimeFormat(
            `en-US-u-ca-${calendar}`,
        ).resolvedOptions().calendar;

        return resolved === calendar || resolved !== "gregory";
    } catch {
        return false;
    }
}
