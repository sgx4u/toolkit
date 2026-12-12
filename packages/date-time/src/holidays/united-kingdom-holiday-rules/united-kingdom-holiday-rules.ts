import type { HolidayRuleType } from "../../types/holiday.type.js";
import type { CalendarDateType } from "../../types/time.type.js";

/** A published date used by a year table. */
function day(
    year: number,
    month: number,
    dayOfMonth: number,
): CalendarDateType {
    return { year, month, day: dayOfMonth };
}

/**
 * Bank holidays for England and Wales.
 *
 * The list is the standing England and Wales bank holidays: New Year's
 * Day, Good Friday, Easter Monday, the early May holiday, the spring
 * holiday, the summer holiday, Christmas Day, and Boxing Day. A weekend
 * holiday moves to the next weekday. When that day is already a holiday,
 * it moves forward again, so a Saturday Christmas and a Sunday Boxing Day
 * are observed on Monday and Tuesday, and a Sunday Christmas is observed
 * on Tuesday because Boxing Day keeps Monday.
 *
 * The early May holiday starts in 1978. The one-off changes are the Spring
 * bank holiday moved in 2012 and 2022, the Diamond Jubilee (2012), the Early
 * May holiday moved to VE Day in 2020, the Platinum Jubilee and the State
 * Funeral of Queen Elizabeth II (2022), and the Coronation (2023). Other
 * one-off holidays, such as 2011 and 2002, are not listed.
 */
export const unitedKingdomHolidayRules: readonly HolidayRuleType[] = [
    {
        name: "New Year's Day",
        type: "bank",
        date: { kind: "fixed", month: 1, day: 1 },
        observed: "next-weekday",
    },
    {
        name: "Good Friday",
        type: "bank",
        date: { kind: "easter-offset", days: -2 },
    },
    {
        name: "Easter Monday",
        type: "bank",
        date: { kind: "easter-offset", days: 1 },
    },
    {
        name: "Early May bank holiday",
        type: "bank",
        date: { kind: "nth-weekday", month: 5, weekday: 1, occurrence: 1 },
        activeFromYear: 1978,
        activeUntilYear: 2019,
    },
    {
        name: "Early May bank holiday",
        type: "bank",
        date: { kind: "year-table", dates: { 2020: day(2020, 5, 8) } },
    },
    {
        name: "Early May bank holiday",
        type: "bank",
        date: { kind: "nth-weekday", month: 5, weekday: 1, occurrence: 1 },
        activeFromYear: 2021,
    },
    {
        name: "Coronation bank holiday",
        type: "bank",
        date: { kind: "year-table", dates: { 2023: day(2023, 5, 8) } },
    },
    {
        name: "Spring bank holiday",
        type: "bank",
        date: { kind: "nth-weekday", month: 5, weekday: 1, occurrence: -1 },
        activeUntilYear: 2011,
    },
    {
        name: "Spring bank holiday",
        type: "bank",
        date: {
            kind: "year-table",
            dates: { 2012: day(2012, 6, 4), 2022: day(2022, 6, 2) },
        },
    },
    {
        name: "Diamond Jubilee bank holiday",
        type: "bank",
        date: { kind: "year-table", dates: { 2012: day(2012, 6, 5) } },
    },
    {
        name: "Platinum Jubilee bank holiday",
        type: "bank",
        date: { kind: "year-table", dates: { 2022: day(2022, 6, 3) } },
    },
    {
        name: "State Funeral of Queen Elizabeth II",
        type: "bank",
        date: { kind: "year-table", dates: { 2022: day(2022, 9, 19) } },
    },
    {
        name: "Spring bank holiday",
        type: "bank",
        date: { kind: "nth-weekday", month: 5, weekday: 1, occurrence: -1 },
        activeFromYear: 2013,
        activeUntilYear: 2021,
    },
    {
        name: "Spring bank holiday",
        type: "bank",
        date: { kind: "nth-weekday", month: 5, weekday: 1, occurrence: -1 },
        activeFromYear: 2023,
    },
    {
        name: "Summer bank holiday",
        type: "bank",
        date: { kind: "nth-weekday", month: 8, weekday: 1, occurrence: -1 },
    },
    {
        name: "Christmas Day",
        type: "bank",
        date: { kind: "fixed", month: 12, day: 25 },
        observed: "next-weekday",
    },
    {
        name: "Boxing Day",
        type: "bank",
        date: { kind: "fixed", month: 12, day: 26 },
        observed: "next-weekday",
    },
];
