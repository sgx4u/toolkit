import type { CalendarDateType } from "../types/time.type.js";
import { addGregorianDays } from "./gregorian.util.js";

/**
 * Easter Sunday as a Gregorian calendar date.
 *
 * @returns The date, or `undefined` for a year outside 1583 through 9999.
 */
export function easterSunday({
    year,
    tradition,
}: {
    year: number;
    tradition: "western" | "orthodox";
}): CalendarDateType | undefined {
    if (year < 1583 || year > 9999) return undefined;
    if (tradition === "orthodox") return orthodoxEaster(year);

    return westernEaster(year);
}

/** Anonymous Gregorian computus. */
function westernEaster(year: number): CalendarDateType {
    const goldenCycleYear = year % 19;
    const century = Math.floor(year / 100);
    const yearInCentury = year % 100;
    const centuryQuarter = Math.floor(century / 4);
    const centuryRemainder = century % 4;
    const moonCorrectionCycle = Math.floor((century + 8) / 25);
    const moonCorrection = Math.floor((century - moonCorrectionCycle + 1) / 3);
    const daysToPaschalFullMoon =
        (19 * goldenCycleYear +
            century -
            centuryQuarter -
            moonCorrection +
            15) %
        30;
    const leapYearQuarter = Math.floor(yearInCentury / 4);
    const leapYearRemainder = yearInCentury % 4;
    const daysToSunday =
        (32 +
            2 * centuryRemainder +
            2 * leapYearQuarter -
            daysToPaschalFullMoon -
            leapYearRemainder) %
        7;
    const lateFullMoonCorrection = Math.floor(
        (goldenCycleYear + 11 * daysToPaschalFullMoon + 22 * daysToSunday) /
            451,
    );
    const month = Math.floor(
        (daysToPaschalFullMoon +
            daysToSunday -
            7 * lateFullMoonCorrection +
            114) /
            31,
    );
    const day =
        ((daysToPaschalFullMoon +
            daysToSunday -
            7 * lateFullMoonCorrection +
            114) %
            31) +
        1;

    return { year, month, day };
}

/** Julian computus, then the Gregorian-Julian difference for that year. */
function orthodoxEaster(year: number): CalendarDateType {
    const leapCycleYear = year % 4;
    const weekCycleYear = year % 7;
    const goldenCycleYear = year % 19;
    const daysToPaschalFullMoon = (19 * goldenCycleYear + 15) % 30;
    const daysToSunday =
        (2 * leapCycleYear + 4 * weekCycleYear - daysToPaschalFullMoon + 34) %
        7;
    const month = Math.floor((daysToPaschalFullMoon + daysToSunday + 114) / 31);
    const day = ((daysToPaschalFullMoon + daysToSunday + 114) % 31) + 1;
    const difference = Math.floor(year / 100) - Math.floor(year / 400) - 2;

    return addGregorianDays({ year, month, day, dayCount: difference });
}
