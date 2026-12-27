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
 * The start is midnight of the first day of the fiscal year in `timeZone`.
 * The end is the first instant of the next fiscal year, so the interval
 * includes the start and excludes the end. With a start month of April and
 * the default `"end-year"` label, fiscal year 2027 runs from 1 April 2026 to
 * 1 April 2027. A non-integer `fiscalYear`, a year whose start or end falls
 * outside the range of `Date`, a missing or unusable start month, or a time
 * zone the runtime cannot use gives `undefined`. The result Dates are new
 * objects.
 *
 * @returns `{ start, end }` in the zone, or `undefined` when the inputs are not usable.
 * @example
 * getFiscalYearInterval({ fiscalYear: 2027, fiscalYearStartMonth: 4, timeZone: "UTC" })?.start.toISOString() // "2026-04-01T00:00:00.000Z"
 * getFiscalYearInterval({ fiscalYear: 2027, fiscalYearStartMonth: 4, timeZone: "UTC" })?.end.toISOString() // "2027-04-01T00:00:00.000Z"
 * getFiscalYearInterval({ fiscalYear: 2026, fiscalYearStartMonth: 4, fiscalYearLabel: "start-year", timeZone: "UTC" })?.start.toISOString() // "2026-04-01T00:00:00.000Z"
 * @see {@link getFiscalYear} Returns the fiscal year label of a date.
 * @see {@link getFiscalQuarter} Returns the quarter inside the fiscal year.
 * @see {@link isWithinInterval} Reports whether a date lies in an interval.
 */
export function getFiscalYearInterval(
    getFiscalYearIntervalArguments: GetFiscalYearIntervalArgumentsType,
): IntervalType | undefined {
    const settings = readFiscalSettings(getFiscalYearIntervalArguments);
    if (settings === undefined) return undefined;

    const timeZone = resolveTimeZone({
        timeZone: getFiscalYearIntervalArguments.timeZone,
    });
    if (timeZone === undefined) return undefined;

    if (!Number.isInteger(getFiscalYearIntervalArguments.fiscalYear)) {
        return undefined;
    }

    const startYear = fiscalStartCalendarYear({
        fiscalYear: getFiscalYearIntervalArguments.fiscalYear,
        settings,
    });
    const start = dateFromInstant(
        startOfCivilDay({
            date: { year: startYear, month: settings.startMonth, day: 1 },
            timeZone,
        }),
    );
    const end = dateFromInstant(
        startOfCivilDay({
            date: { year: startYear + 1, month: settings.startMonth, day: 1 },
            timeZone,
        }),
    );
    if (start === undefined || end === undefined) return undefined;

    return { start, end };
}
