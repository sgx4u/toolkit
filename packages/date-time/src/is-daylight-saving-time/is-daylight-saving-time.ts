import { readDateInput } from "../utils/date-input.util.js";
import {
    instantFromWallTime,
    offsetMillisecondsAt,
    readDateParts,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import type { IsDaylightSavingTimeArgumentsType } from "./is-daylight-saving-time.type.js";

/**
 * Reports whether an instant is in daylight saving time.
 *
 * Daylight saving means the offset is greater than the smaller of the
 * offsets on 1 January and 1 July of that year in the zone. A value that
 * is not a real date returns `false`.
 *
 * @throws {@link RangeError} When `timeZone` is unknown.
 * @example
 * isDaylightSavingTime({
 *   date: "2026-01-15T00:00:00Z",
 *   timeZone: "America/New_York",
 * }); // false
 */
export function isDaylightSavingTime({
    date,
    timeZone,
}: IsDaylightSavingTimeArgumentsType): boolean {
    const zone = resolveTimeZone({
        functionName: "isDaylightSavingTime",
        timeZone,
    });
    const instant = readDateInput({
        functionName: "isDaylightSavingTime",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    const epochMilliseconds = instant.getTime();
    const { year } = readDateParts({ epochMilliseconds, timeZone: zone });
    const offsetOnFirstOf = (month: number) =>
        offsetMillisecondsAt({
            epochMilliseconds: instantFromWallTime({
                functionName: "isDaylightSavingTime",
                parts: {
                    year,
                    month,
                    day: 1,
                    hour: 12,
                    minute: 0,
                    second: 0,
                    millisecond: 0,
                },
                timeZone: zone,
                disambiguation: "compatible",
            }),
            timeZone: zone,
        });
    const standard = Math.min(offsetOnFirstOf(1), offsetOnFirstOf(7));

    return (
        offsetMillisecondsAt({ epochMilliseconds, timeZone: zone }) > standard
    );
}
