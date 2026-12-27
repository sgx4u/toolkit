/**
 * Reports whether year, month and day form a real calendar date.
 *
 * A year below 20 is 2000 plus that year, and one from 20 to 99 is 1900 plus
 * that year. `before` also requires the date to be today or earlier.
 *
 * @example
 * isCalendarDate("75", "03", "30") // true
 */
export function isCalendarDate(
    yearText: string,
    monthText: string,
    dayText: string,
    before = false,
): boolean {
    const month = Number.parseInt(monthText, 10) - 1;
    const day = Number.parseInt(dayText, 10);
    let year = Number.parseInt(yearText, 10);
    if (year < 20) year += 2000;
    else if (year < 100) year += 1900;

    // Text that is not a number gives an invalid date, whose parts are `NaN`.
    const date = new Date(year, month, day);

    return (
        date.getFullYear() === year &&
        date.getMonth() === month &&
        date.getDate() === day &&
        (!before || date.getTime() <= Date.now())
    );
}

/**
 * Reports whether `yymmdd` or `yyyymmdd` text is a real calendar date, with a
 * two-digit year and `before` read as `isCalendarDate` reads them.
 *
 * @example
 * isCompactDate("750330") // true
 */
export function isCompactDate(text: string, before = false): boolean {
    return isCalendarDate(
        text.slice(0, -4),
        text.slice(-4, -2),
        text.slice(-2),
        before,
    );
}
