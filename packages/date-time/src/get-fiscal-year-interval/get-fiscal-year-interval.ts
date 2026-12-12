import type { IntervalType } from "../types/interval.type.js";
import {
    fiscalStartCalendarYear,
    readFiscalSettings,
} from "../utils/fiscal.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetFiscalYearIntervalArgumentsType } from "./get-fiscal-year-interval.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";
import { startOfCivilDay } from "../utils/wall-time.util.js";

/**
 * Returns the half-open interval of a fiscal year.
 *
 * The end is the first instant of the next fiscal year.
 *
 * @returns `{ start, end }` in the zone, or `undefined` when `fiscalYear` is not an integer or is outside the range of `Date`.
 * @throws {@link TypeError} When `fiscalYearStartMonth` is missing.
 * @throws {@link RangeError} When the start month or `timeZone` is not usable.
 * @example
 * getFiscalYearInterval({ fiscalYear: 2027, fiscalYearStartMonth: 4, timeZone: "UTC" })?.start.toISOString(); // "2026-04-01T00:00:00.000Z"
 */
export function getFiscalYearInterval(
    getFiscalYearIntervalArguments: GetFiscalYearIntervalArgumentsType,
): IntervalType | undefined {
    const settings = readFiscalSettings({
        options: getFiscalYearIntervalArguments,
        functionName: "getFiscalYearInterval",
    });
    const timeZone = resolveTimeZone({
        functionName: "getFiscalYearInterval",
        timeZone: getFiscalYearIntervalArguments.timeZone,
    });
    if (
        typeof getFiscalYearIntervalArguments.fiscalYear !== "number" ||
        !Number.isInteger(getFiscalYearIntervalArguments.fiscalYear)
    ) {
        return undefined;
    }

    const startYear = fiscalStartCalendarYear({
        fiscalYear: getFiscalYearIntervalArguments.fiscalYear,
        settings,
    });
    const startOfYear = (year: number) =>
        dateFromInstant(
            startOfCivilDay({
                date: { year, month: settings.startMonth, day: 1 },
                timeZone,
            }),
        );
    const start = startOfYear(startYear);
    const end = startOfYear(startYear + 1);
    if (start === undefined || end === undefined) return undefined;

    return { start, end };
}
