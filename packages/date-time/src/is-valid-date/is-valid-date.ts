import { readDateInput } from "../utils/date-input.util.js";

/**
 * Reports whether `value` is a real date.
 *
 * A `Date` is valid when its time value is finite, including a `Date`
 * created in another realm. A `number` is Unix time in milliseconds and
 * is valid on the range `-8640000000000000` through `8640000000000000`.
 * A string is valid when it is a real `YYYY-MM-DD` calendar date, or a
 * date-time with an explicit `Z`, `±HH:mm`, `±HH:mm:ss`, or `±HHmm` offset,
 * in-range clock fields and any number of fractional digits. `2024-02-30` is
 * invalid. Ordinary invalid input, including
 * `null`, `undefined`, a boolean, an object, or an array, returns `false`.
 *
 * @example
 * isValidDate("2024-02-29T00:00:00+0530") // true
 * isValidDate("2024-02-30") // false
 * isValidDate(new Date(NaN)) // false
 * isValidDate(0) // true
 * @see {@link toDate} Returns a new `Date` for a usable date value.
 * @see {@link isValidTimeZone} Reports whether a time zone name is usable.
 * @see {@link matchesDatePattern} Reports whether text fits a date pattern and is a real date.
 */
export function isValidDate(value: unknown): boolean {
    return readDateInput({ value, timeZone: "UTC" }) !== undefined;
}
