/**
 * A value a date function can accept.
 *
 * A `Date` is an instant. A `number` is Unix time in milliseconds. A
 * `string` is a `YYYY-MM-DD` calendar date or an ISO date-time with an
 * explicit offset; fractional digits after the third are cut off, not
 * rounded. A calendar date is midnight in the time zone of the call,
 * and a day that zone skipped whole, such as `2011-12-30` in
 * `Pacific/Apia`, is not a date there. Membership in this union is not validity:
 * `new Date(Number.NaN)` and `"2024-02-30"` are members, and `isValidDate`
 * returns `false` for both.
 */
export type DateInputType = Date | number | string;
