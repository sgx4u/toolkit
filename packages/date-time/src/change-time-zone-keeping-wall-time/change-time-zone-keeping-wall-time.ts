import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import {
    instantFromWallTime,
    readDateParts,
    readTimeZoneName,
} from "../utils/time-zone.util.js";
import type { ChangeTimeZoneKeepingWallTimeArgumentsType } from "./change-time-zone-keeping-wall-time.type.js";

/**
 * Keeps the clock reading and moves it into another time zone.
 *
 * A 09:00 meeting in Kolkata becomes 09:00 in London, which is a different
 * instant. The clock reading is taken in `fromTimeZone` and rebuilt in
 * `toTimeZone`. A date-only string is midnight in `fromTimeZone`. When that
 * clock time is skipped or repeated in the destination, `disambiguation`
 * chooses the instant: `"compatible"` moves a skipped time forward by the gap
 * and keeps the earlier instant of a repeated time, `"earlier"` and `"later"`
 * pick that side, and `"reject"` gives `undefined`. A value of `date` that is
 * not a real date or a zone the runtime cannot use gives `undefined`. The
 * result is a `Date` that does not share an object with the input, and the
 * input is not mutated.
 *
 * @returns A `Date` for the same clock reading in `toTimeZone`, or
 * `undefined` when the call cannot produce one.
 * @example
 * changeTimeZoneKeepingWallTime({
 *   date: "2026-11-26T03:30:00+05:30",
 *   fromTimeZone: "Asia/Kolkata",
 *   toTimeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T03:30:00.000Z"
 * @see {@link getUtcOffset} Reads the offset at an instant.
 * @see {@link createDate} Builds an instant from wall-clock fields.
 * @see {@link convertToTimeZone} Shows a time as wall-clock fields in another zone.
 */
export function changeTimeZoneKeepingWallTime(
    changeTimeZoneKeepingWallTimeArguments: ChangeTimeZoneKeepingWallTimeArgumentsType,
): Date | undefined {
    const {
        date,
        fromTimeZone,
        toTimeZone,
        disambiguation = "compatible",
    } = changeTimeZoneKeepingWallTimeArguments;
    const source = readTimeZoneName({ timeZone: fromTimeZone });
    const target = readTimeZoneName({ timeZone: toTimeZone });
    if (source === undefined || target === undefined) return undefined;

    const instant = readDateInput({
        value: date,
        timeZone: source,
    });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: source,
    });
    const moved = instantFromWallTime({
        parts,
        timeZone: target,
        disambiguation,
    });
    if (moved === undefined) return undefined;

    return dateFromInstant(moved);
}
