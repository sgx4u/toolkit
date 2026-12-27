import { iso } from "zod/mini";
import type { ZodMiniISODate } from "zod/mini";

let schema: ZodMiniISODate | undefined;

/**
 * Reports whether text is an ISO 8601 calendar date, by the rules of Zod's
 * `iso.date`.
 *
 * The answer is the one `z.iso.date()` gives, so it agrees with a Zod
 * schema in the same application. The form is `YYYY-MM-DD`. The month is
 * 01 through 12 and the day must exist in that month, so `2021-02-29`
 * gives `false` and `2020-02-29` gives `true`. A one-digit month, a time
 * suffix and empty text give `false`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * isIsoDate("2020-01-01") // true
 * isIsoDate("2020-02-29") // true
 * isIsoDate("2021-02-29") // false
 * isIsoDate("2020-1-1") // false
 * @see {@link isIsoTime} Checks an ISO 8601 time of day.
 * @see {@link isIsoDateTime} Checks an ISO 8601 date and time.
 */
export function isIsoDate(text: string): boolean {
    schema ??= iso.date();

    return schema.safeParse(text).success;
}
