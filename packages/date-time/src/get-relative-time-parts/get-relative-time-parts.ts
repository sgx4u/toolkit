import type { RelativeTimePartsType } from "../types/relative-time.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { chooseRelativeTime } from "../utils/relative-time.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetRelativeTimePartsArgumentsType } from "./get-relative-time-parts.type.js";

/**
 * Returns the signed relative-time value and the unit that was chosen.
 *
 * The call takes the date itself or one arguments object. Negative means the
 * past. `"auto"` never chooses weeks; pass `unit: "week"` to count weeks. The
 * comparison is elapsed time, not a calendar-day name. A value of zero is
 * never negative zero. An unusable zone, or a date or `now` that is not
 * usable gives `undefined`.
 *
 * @returns The value and the unit, or `undefined` when `date` or `now` is not usable.
 * @example
 * getRelativeTimeParts({
 *     date: "2026-01-01T03:00:00Z",
 *     now: "2026-01-01T00:00:00Z",
 * }); // { value: 3, unit: "hour" }
 * getRelativeTimeParts({
 *     date: "2026-01-01T00:00:00Z",
 *     now: "2026-01-01T03:00:00Z",
 * }); // { value: -3, unit: "hour" }
 * getRelativeTimeParts({
 *     date: "2026-01-08T00:00:00Z",
 *     now: "2026-01-01T00:00:00Z",
 *     unit: "week",
 * }); // { value: 1, unit: "week" }
 * @see {@link formatRelativeTime} Writes the chosen unit as text.
 * @see {@link getCountdownParts} Splits the time remaining until a target.
 * @see {@link formatRelativeCalendarDay} Formats a date as a nearby day plus a time, then as a full date.
 * @see {@link getMillisecondsUntilNextUnit} Returns the delay until the next unit boundary.
 */
export function getRelativeTimeParts(
    input: DateInputType | GetRelativeTimePartsArgumentsType,
): RelativeTimePartsType | undefined {
    const {
        date,
        unit = "auto",
        now,
        timeZone: timeZoneOption,
    }: GetRelativeTimePartsArgumentsType = isArgumentsObject(input)
        ? input
        : { date: input };

    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const instant = readDateInput({ value: date, timeZone });
    if (instant === undefined) return undefined;

    const reference = readNowInput({ now, timeZone });
    if (reference === undefined) return undefined;

    return chooseRelativeTime({
        laterEpoch: instant.getTime(),
        earlierEpoch: reference.getTime(),
        timeZone,
        unit,
    });
}
