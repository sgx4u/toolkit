import { isArgumentsObject } from "./arguments.util.js";
import { easterSunday } from "./easter.util.js";
import type { ConfiguredHolidayType } from "../types/configured-holiday.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    HolidayType,
    HolidayRuleType,
    ObservancePolicyType,
} from "../types/holiday.type.js";
import type { CalendarDateType, WeekdayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { readIntegerInRange } from "./integer.util.js";
import { readDateInput } from "./date-input.util.js";
import { parseCalendarText } from "./date-string.util.js";
import {
    addGregorianDays,
    daysInGregorianMonth,
    gregorianDayNumber,
    isRealGregorianDay,
    isoWeekdayNumber,
    nthWeekdayOfMonth,
} from "./gregorian.util.js";
import { maximumEpochMilliseconds, readDateParts } from "./time-zone.util.js";

const defaultWeekend: readonly WeekdayType[] = [6, 7];

/**
 * Holidays produced by a list of rules in one year, sorted by observed date.
 *
 * A holiday is listed in the year its rule is read for, even when its date
 * or its observed day falls in the neighbouring year. A year missing from a
 * `"year-table"` rule produces nothing for that rule. A holiday that stays
 * on its own date is placed before the substitutes, so a substitute never
 * takes a day that a public or bank holiday owns, in this year or a
 * neighbouring one. When a substitute day lands on a taken day, it moves
 * forward to the next free day. Of two substitutes, the one from the earlier
 * year is placed first. Policies other than `"none"` also skip Saturday and
 * Sunday while moving. Two holidays that stay on the same date both keep it.
 */
export function holidaysInYear({
    year,
    rules,
}: {
    year: number;
    rules: readonly HolidayRuleType[];
}): HolidayType[] {
    const { staying, moving } = observedHolidays({ year, rules });
    const taken = new Set<number>();
    for (const holiday of staying) {
        if (isDayOff(holiday)) {
            taken.add(gregorianDayNumber(holiday.observedDate));
        }
    }

    // A substitute moves only a few days, so only one of December or January
    // can meet a holiday of a neighbouring year.
    const nearsAnotherYear = moving.some(
        ({ date }) => date.month === 12 || date.month === 1,
    );
    if (nearsAnotherYear) {
        const previous = observedHolidays({ year: year - 1, rules });
        const following = observedHolidays({ year: year + 1, rules });
        for (const holiday of [...previous.staying, ...following.staying]) {
            if (isDayOff(holiday)) {
                taken.add(gregorianDayNumber(holiday.observedDate));
            }
        }

        placeSubstitutes({ moving: previous.moving, taken });
    }

    const placed = [...staying, ...placeSubstitutes({ moving, taken })];

    return placed.sort((first, second) => {
        const byDate =
            gregorianDayNumber(first.observedDate) -
            gregorianDayNumber(second.observedDate);

        // Code-unit order, so the result does not depend on the runtime locale.
        if (byDate !== 0) return byDate;
        if (first.name === second.name) return 0;

        return first.name < second.name ? -1 : 1;
    });
}

/**
 * The holidays of one year before substitutes yield to taken days, split into
 * those on their own date and those on a substitute day.
 */
function observedHolidays({
    year,
    rules,
}: {
    year: number;
    rules: readonly HolidayRuleType[];
}): { staying: HolidayType[]; moving: HolidayType[] } {
    const staying: HolidayType[] = [];
    const moving: HolidayType[] = [];
    for (const rule of rules) {
        if (!ruleIsActive({ rule, year })) {
            continue;
        }

        const policy = rule.observed ?? "none";
        for (const date of datesForRule({ rule, year })) {
            const observedDate = observeDate({
                date,
                policy,
                weekendDays: defaultWeekend,
            });
            (gregorianDayNumber(observedDate) === gregorianDayNumber(date)
                ? staying
                : moving
            ).push({
                name: rule.name,
                type: rule.type ?? "public",
                // Copies, so a caller cannot change the rule's own table.
                date: { ...date },
                observedDate: { ...observedDate },
            });
        }
    }

    return { staying, moving };
}

/**
 * Moves each substitute day past the taken days and weekends, in order, and
 * adds the day a public or bank holiday gets to `taken`.
 */
function placeSubstitutes({
    moving,
    taken,
}: {
    moving: readonly HolidayType[];
    taken: Set<number>;
}): HolidayType[] {
    return moving.map((holiday) => {
        let observed = holiday.observedDate;
        while (
            taken.has(gregorianDayNumber(observed)) ||
            isWeekend({ date: observed, weekendDays: defaultWeekend })
        ) {
            observed = addGregorianDays({ ...observed, dayCount: 1 });
        }

        if (isDayOff(holiday)) taken.add(gregorianDayNumber(observed));

        return { ...holiday, observedDate: observed };
    });
}

/** Whether a holiday closes its day for everyone, as a public or bank holiday does. */
function isDayOff({ type }: HolidayType): boolean {
    return type === "public" || type === "bank";
}

/** Whether the rule applies in `year`. */
function ruleIsActive({
    rule,
    year,
}: {
    rule: HolidayRuleType;
    year: number;
}): boolean {
    return (
        year >= (rule.activeFromYear ?? year) &&
        year <= (rule.activeUntilYear ?? year)
    );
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
        const date = nthWeekdayOfMonth({
            year,
            month: ruleDate.month,
            weekday: ruleDate.weekday,
            occurrence: ruleDate.occurrence,
        });

        return date === undefined ? [] : [date];
    }

    if (ruleDate.kind === "weekday-on-or-after") {
        const first = { year, month: ruleDate.month, day: ruleDate.day };
        if (!isRealGregorianDay(first)) return [];

        const wait = (ruleDate.weekday - isoWeekdayNumber(first) + 7) % 7;

        return [addGregorianDays({ ...first, dayCount: wait })];
    }

    if (ruleDate.kind === "easter-offset") {
        const easter = easterSunday({
            year,
            tradition: ruleDate.tradition ?? "western",
        });
        if (easter === undefined) return [];

        return [
            addGregorianDays({
                ...easter,
                dayCount: ruleDate.days,
            }),
        ];
    }

    if (ruleDate.kind === "year-table") {
        // Only the table's own keys count, so `Object.prototype` adds nothing.
        const published = Object.hasOwn(ruleDate.dates, year)
            ? ruleDate.dates[year]
            : undefined;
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

    const weekday = isoWeekdayNumber(date);
    const move = (dayCount: number): CalendarDateType =>
        addGregorianDays({ ...date, dayCount });
    if (policy === "sunday-to-monday") return weekday === 7 ? move(1) : date;
    if (policy === "next-monday") return move(8 - weekday);
    if (policy === "nearest-weekday") {
        const preferred = weekday === 7 ? 1 : -1;
        for (let distance = 1; distance <= 6; distance += 1) {
            for (const direction of [preferred, -preferred]) {
                const candidate = move(direction * distance);
                if (!isWeekend({ date: candidate, weekendDays })) {
                    return candidate;
                }
            }
        }

        return move(preferred);
    }

    let dayCount = 1;
    while (isWeekend({ date: move(dayCount), weekendDays })) dayCount += 1;

    return move(dayCount);
}

/** Whether a date is on one of the weekend days. */
function isWeekend({
    date,
    weekendDays,
}: {
    date: CalendarDateType;
    weekendDays: readonly WeekdayType[];
}): boolean {
    return weekendDays.includes(isoWeekdayNumber(date));
}

/**
 * Gregorian dates whose Intl calendar fields match a month and day. Days
 * outside the `Date` range are skipped, and a year the engine cannot format
 * has none.
 */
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
    // A day outside the `Date` range cannot be formatted, so the walk skips it.
    const first = Math.max(
        gregorianDayNumber({ year, month: 1, day: 1 }) * MILLISECONDS_PER_DAY,
        -maximumEpochMilliseconds,
    );
    const last = Math.min(
        gregorianDayNumber({ year, month: 12, day: 31 }) * MILLISECONDS_PER_DAY,
        maximumEpochMilliseconds,
    );
    try {
        for (
            let cursor = first;
            cursor <= last;
            cursor += MILLISECONDS_PER_DAY
        ) {
            const parts = formatter.formatToParts(new Date(cursor));
            const monthValue = calendarMonthNumber({
                calendar,
                value: parts.find((part) => part.type === "month")?.value,
            });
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
        }
    } catch {
        // The engine's calendar data fails for some far years, such as 100000 in the Chinese calendar. Bad data gives no match.
        return [];
    }

    return matches;
}

/**
 * Hebrew months in the order of the year from Tishri, as `en-US` names
 * them. Adar I is month 6 and only leap years have it; Adar and Adar II are
 * both month 7, so a rule for Purim matches every year.
 */
const hebrewMonths: Readonly<Record<string, number>> = {
    Tishri: 1,
    Heshvan: 2,
    Kislev: 3,
    Tevet: 4,
    Shevat: 5,
    "Adar I": 6,
    Adar: 7,
    "Adar II": 7,
    Nisan: 8,
    Iyar: 9,
    Sivan: 10,
    Tamuz: 11,
    Av: 12,
    Elul: 13,
};

/**
 * The month number of a formatted calendar month. `Intl` names Hebrew months
 * and marks a Chinese or Korean leap month as `6bis`, which is no month
 * number, so a rule never matches a leap month.
 *
 * @returns The month number, or `undefined` for a leap month.
 */
function calendarMonthNumber({
    calendar,
    value,
}: {
    calendar: string;
    value: string | undefined;
}): number | undefined {
    if (value !== undefined && /^\d+$/.test(value)) return Number(value);

    return calendar === "hebrew" && value !== undefined
        ? hebrewMonths[value]
        : undefined;
}

/** A configured holiday as a civil day in one zone. */
type ConfiguredHolidayDayType = {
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
 * @returns The holidays, or `undefined` when an entry is not a date or `{ date, name? }`, or an entry's date is not a real date.
 */
export function readConfiguredHolidays({
    holidays,
    timeZone,
}: {
    holidays: readonly (ConfiguredHolidayType | DateInputType)[] | undefined;
    timeZone: string;
}): ConfiguredHolidayDayType[] | undefined {
    if (holidays === undefined) return [];

    const read: ConfiguredHolidayDayType[] = [];
    for (const holiday of holidays) {
        const entry = isArgumentsObject(holiday) ? holiday : { date: holiday };
        const day = civilDayOf({ value: entry.date, timeZone });
        if (day === undefined) return undefined;

        read.push({ ...entry, day });
    }

    return read;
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
}: {
    value: unknown;
    timeZone: string;
}): number | undefined {
    const written =
        typeof value === "string" ? parseCalendarText(value) : undefined;
    if (written !== undefined) return gregorianDayNumber(written);

    const date = readDateInput({ value, timeZone });

    return date === undefined
        ? undefined
        : gregorianDayNumber(
              readDateParts({ epochMilliseconds: date.getTime(), timeZone }),
          );
}

/**
 * Finds the holiday that falls on a calendar date.
 *
 * A rule read for one year can give a day in the year before or after, such
 * as a first Monday from 29 December or an observed day, so the neighbouring
 * years are read as well. A public or bank holiday comes before the others on
 * the day, then the year of the date comes first.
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
    const key = gregorianDayNumber(date);
    const matches = [date.year, date.year - 1, date.year + 1].flatMap((year) =>
        holidaysOfYear(year).filter(
            (holiday) =>
                gregorianDayNumber(holiday.date) === key ||
                (matchObservedDate &&
                    gregorianDayNumber(holiday.observedDate) === key),
        ),
    );

    return matches.find(isDayOff) ?? matches[0];
}

/**
 * A list of holiday rules.
 *
 * @returns The same list, or `undefined` when a rule or a value is outside what the rule allows, such as 30 February.
 */
export function readHolidayRules({
    rules,
}: {
    rules: readonly HolidayRuleType[];
}): readonly HolidayRuleType[] | undefined {
    return rules.every(isUsableRule) ? rules : undefined;
}

/** Whether one holiday rule can be used. */
function isUsableRule(rule: HolidayRuleType): boolean {
    for (const name of ["activeFromYear", "activeUntilYear"] as const) {
        if (
            rule[name] !== undefined &&
            readIntegerInRange({
                value: rule[name],
                minimum: -271_820,
                maximum: 275_759,
            }) === undefined
        ) {
            return false;
        }
    }

    return isUsableDateRule(rule.date);
}

/** Whether one holiday date rule can be used. */
function isUsableDateRule(dateRule: HolidayRuleType["date"]): boolean {
    const integer = (
        name: string,
        minimum: number,
        maximum: number,
    ): number | undefined =>
        readIntegerInRange({
            value: (dateRule as unknown as Record<string, number>)[
                name
            ] as number,
            minimum,
            maximum,
        });
    switch (dateRule.kind) {
        case "weekday-on-or-after":
        case "fixed": {
            const month = integer("month", 1, 12);

            return (
                month !== undefined &&
                integer(
                    "day",
                    1,
                    daysInGregorianMonth({ year: 2024, month }),
                ) !== undefined
            );
        }
        case "nth-weekday": {
            const occurrence = integer("occurrence", -5, 5);
            return (
                integer("month", 1, 12) !== undefined &&
                occurrence !== undefined &&
                occurrence !== 0
            );
        }
        case "easter-offset":
            return integer("days", -366, 366) !== undefined;
        case "intl-calendar":
            return (
                integer("month", 1, 13) !== undefined &&
                integer("day", 1, 31) !== undefined &&
                isKnownCalendar(dateRule.calendar)
            );
        case "year-table":
            for (const [year, date] of Object.entries(dateRule.dates)) {
                if (
                    ![date.year, date.month, date.day].every(
                        Number.isInteger,
                    ) ||
                    !isRealGregorianDay(date) ||
                    String(date.year) !== year
                ) {
                    return false;
                }
            }
            return true;
    }
}

/** A calendar the runtime formats with, not one it quietly replaces by Gregorian. */
function isKnownCalendar(calendar: string): boolean {
    // A two-letter part starts another locale key, as in `hebrew-nu-arab`.
    if (!/^[a-z\d]{3,8}(?:-[a-z\d]{3,8})*$/i.test(calendar)) {
        return false;
    }

    const resolved = new Intl.DateTimeFormat(
        `en-US-u-ca-${calendar}`,
    ).resolvedOptions().calendar;

    return resolved === calendar || resolved !== "gregory";
}
