import type { CalendarDateType } from "../types/time.type.js";
import { readIntegerInRange } from "./integer.util.js";

/** Which calendar year labels a fiscal year. */
type FiscalYearLabelType = "start-year" | "end-year";

/** A checked fiscal-year configuration. */
type FiscalSettingsType = {
    startMonth: number;
    label: FiscalYearLabelType;
};

/**
 * Fiscal-year settings.
 *
 * @returns The settings, or `undefined` when the start month is missing or outside 1 through 12.
 */
export function readFiscalSettings({
    fiscalYearStartMonth,
    fiscalYearLabel: label = "end-year",
}: {
    fiscalYearStartMonth: number;
    fiscalYearLabel?: FiscalYearLabelType;
}): FiscalSettingsType | undefined {
    const startMonth = readIntegerInRange({
        value: fiscalYearStartMonth,
        minimum: 1,
        maximum: 12,
    });
    if (startMonth === undefined) return undefined;

    return { startMonth, label };
}

/**
 * The fiscal year label for a calendar date.
 *
 * A start month of January makes the fiscal year the calendar year.
 * With April and `"end-year"`, April 2026 through March 2027 is 2027.
 */
export function fiscalYearOf({
    date,
    settings,
}: {
    date: CalendarDateType;
    settings: FiscalSettingsType;
}): number {
    if (settings.startMonth === 1) return date.year;

    const started = date.month >= settings.startMonth;
    if (settings.label === "end-year") {
        return started ? date.year + 1 : date.year;
    }

    return started ? date.year : date.year - 1;
}

/**
 * The fiscal quarter, from 1 through 4.
 */
export function fiscalQuarterOf({
    date,
    settings,
}: {
    date: CalendarDateType;
    settings: FiscalSettingsType;
}): 1 | 2 | 3 | 4 {
    const monthsFromStart = (date.month - settings.startMonth + 12) % 12;

    return (Math.floor(monthsFromStart / 3) + 1) as 1 | 2 | 3 | 4;
}

/**
 * The calendar year in which a labeled fiscal year starts.
 */
export function fiscalStartCalendarYear({
    fiscalYear,
    settings,
}: {
    fiscalYear: number;
    settings: FiscalSettingsType;
}): number {
    if (settings.startMonth === 1) return fiscalYear;
    if (settings.label === "end-year") return fiscalYear - 1;

    return fiscalYear;
}
