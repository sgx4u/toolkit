import { setPartsOnInstant } from "../utils/arithmetic.util.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { arePartsInRange } from "../utils/validated-parts.util.js";
import type { SetDatePartsArgumentsType } from "./set-date-parts.type.js";

/**
 * Returns a date with some wall-clock fields replaced.
 *
 * Omitted fields stay as they are in `timeZone`. A day that does not exist
 * in the resulting month is clamped to the last real day, or gives
 * `undefined` when `overflow` is `"reject"`. A `date` or field that is not
 * usable, such as month `13`, gives `undefined`. `"compatible"` moves a
 * skipped wall time forward by the gap and keeps the earlier instant of a
 * repeated time. On 2024-03-10 in `America/New_York`, hour `2` and minute
 * `30` do not exist, so the result is 3:30 local. `"reject"` on that gap
 * or on a repeated time gives `undefined`. On the 2024-11-03 overlap,
 * `"later"` selects the second 1:30. The input is not mutated, and the
 * result is a new `Date`.
 *
 * @example
 * setDateParts({ date: "2026-01-15T00:00:00Z", parts: { day: 31 }, timeZone: "UTC" })?.toISOString() // "2026-01-31T00:00:00.000Z"
 * setDateParts({ date: "2026-01-31T00:00:00Z", parts: { month: 2 }, timeZone: "UTC" })?.toISOString() // "2026-02-28T00:00:00.000Z"
 * setDateParts({ date: "2024-03-10T06:30:00Z", parts: { hour: 2, minute: 30 }, timeZone: "America/New_York" })?.toISOString() // "2024-03-10T07:30:00.000Z"
 * @see {@link getDateParts} Reads the wall-clock fields this function replaces.
 * @see {@link createDate} Builds an instant from a full set of fields.
 * @see {@link addDuration} Uses the same overflow and disambiguation options.
 */
export function setDateParts(
    setDatePartsArguments: SetDatePartsArgumentsType,
): Date | undefined {
    const {
        date,
        parts,
        timeZone,
        disambiguation = "compatible",
        overflow = "constrain",
    } = setDatePartsArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const resolved = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (resolved === undefined || !arePartsInRange(parts)) return undefined;

    const instant = setPartsOnInstant({
        epochMilliseconds: resolved.getTime(),
        parts,
        timeZone: zone,
        disambiguation,
        overflow,
    });
    if (instant === undefined) return undefined;

    return dateFromInstant(instant);
}
