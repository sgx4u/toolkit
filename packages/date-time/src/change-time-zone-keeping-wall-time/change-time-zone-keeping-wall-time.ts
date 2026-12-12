import { readDateInput, dateFromInstant } from "../utils/date-input.util.js";
import {
    assertTimeZoneName,
    instantFromWallTime,
    readDateParts,
    resolveDisambiguation,
} from "../utils/time-zone.util.js";
import type { ChangeTimeZoneKeepingWallTimeArgumentsType } from "./change-time-zone-keeping-wall-time.type.js";

/**
 * Keeps the clock reading and moves it into another time zone.
 *
 * A 09:00 meeting in Kolkata becomes 09:00 in London, which is a different instant.
 *
 * @returns A new `Date`, or `undefined` when `date` is not a real date.
 * @throws {@link RangeError} When a zone is unknown, `disambiguation` is not a known mode, or `"reject"` hits a gap or overlap.
 * @example
 * changeTimeZoneKeepingWallTime({
 *   date: "2026-11-26T03:30:00+05:30",
 *   fromTimeZone: "Asia/Kolkata",
 *   toTimeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T03:30:00.000Z"
 */
export function changeTimeZoneKeepingWallTime({
    date,
    fromTimeZone,
    toTimeZone,
    disambiguation,
}: ChangeTimeZoneKeepingWallTimeArgumentsType): Date | undefined {
    const source = assertTimeZoneName({
        functionName: "changeTimeZoneKeepingWallTime",
        timeZone: fromTimeZone,
        argumentName: "fromTimeZone",
    });
    const target = assertTimeZoneName({
        functionName: "changeTimeZoneKeepingWallTime",
        timeZone: toTimeZone,
        argumentName: "toTimeZone",
    });

    const resolvedDisambiguation = resolveDisambiguation({
        value: disambiguation,
        functionName: "changeTimeZoneKeepingWallTime",
    });
    const instant = readDateInput({
        functionName: "changeTimeZoneKeepingWallTime",
        value: date,
        timeZone: source,
    });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: source,
    });
    return dateFromInstant(
        instantFromWallTime({
            functionName: "changeTimeZoneKeepingWallTime",
            parts,
            timeZone: target,
            disambiguation: resolvedDisambiguation,
        }),
    );
}
