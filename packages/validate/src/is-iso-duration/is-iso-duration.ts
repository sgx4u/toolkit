import { iso } from "zod/mini";
import type { ZodMiniISODuration } from "zod/mini";

let schema: ZodMiniISODuration | undefined;

/**
 * Reports whether text is an ISO 8601 duration, by the rules of Zod's
 * `iso.duration`.
 *
 * The answer is the one `z.iso.duration()` gives, so it agrees with a Zod
 * schema in the same application. The form is `P` followed by years,
 * months, weeks or days, then optional `T` and hours, minutes or
 * seconds. Weeks cannot mix with the other date units. A fraction is
 * allowed on seconds. A leading minus, `P` alone, `PT` alone and empty
 * text give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isIsoDuration("P1Y2M3DT4H5M6S") // true
 * isIsoDuration("PT1S") // true
 * isIsoDuration("P1W") // true
 * isIsoDuration("P1Y2W") // false
 * @see {@link isIsoDateTime} Checks an ISO 8601 date and time.
 * @see {@link isIsoDate} Checks an ISO 8601 calendar date.
 */
export function isIsoDuration(text: string): boolean {
    schema ??= iso.duration();

    return schema.safeParse(text).success;
}
