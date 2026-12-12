import type { TemporalInstantLikeType } from "../types/temporal.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";

/**
 * Returns a `Date` from a Temporal instant or zoned date-time.
 *
 * Any object with a finite numeric `epochMilliseconds` qualifies. The
 * package does not depend on Temporal.
 *
 * @param value - An object with `epochMilliseconds`.
 * @returns A new `Date` at that instant, or `undefined` when the value is not usable.
 * @example
 * fromTemporal({ epochMilliseconds: 0 })?.toISOString(); // "1970-01-01T00:00:00.000Z"
 */
export function fromTemporal(value: TemporalInstantLikeType): Date | undefined {
    if (
        value === null ||
        typeof value !== "object" ||
        typeof value.epochMilliseconds !== "number"
    ) {
        return undefined;
    }

    return dateFromInstant(value.epochMilliseconds);
}
