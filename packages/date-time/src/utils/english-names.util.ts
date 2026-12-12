/** English month names, January first. */
export const longMonthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
] as const;

/** English weekday names, Monday first, as the ISO weekday numbers run. */
export const longWeekdayNames = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
] as const;

/** Three-letter English month names, January first. */
export const shortMonthNames: readonly string[] =
    /* @__PURE__ */ longMonthNames.map((name) => name.slice(0, 3));

/** Three-letter English weekday names, Monday first. */
export const shortWeekdayNames: readonly string[] =
    /* @__PURE__ */ longWeekdayNames.map((name) => name.slice(0, 3));

/**
 * @param value - A number from 0 through 99.
 * @returns Two digits.
 */
export function padTwoDigits(value: number): string {
    return String(value).padStart(2, "0");
}
