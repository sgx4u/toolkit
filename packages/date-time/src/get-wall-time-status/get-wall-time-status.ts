import type { WallTimeStatusType } from "../types/time-zone.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";
import {
    assertTimeZoneName,
    findWallTimeInstants,
} from "../utils/time-zone.util.js";
import {
    assertPartsObject,
    readValidatedParts,
} from "../utils/validated-parts.util.js";
import type { GetWallTimeStatusArgumentsType } from "./get-wall-time-status.type.js";

/**
 * Reports whether a wall time exists once, never, or twice.
 *
 * @returns `"valid"`, `"skipped"`, or `"repeated"`, or `undefined` when `parts` is not a real calendar day and time that `Date` can store.
 * @throws {@link TypeError} When `parts` is not an object.
 * @throws {@link RangeError} When the zone is unknown.
 * @example
 * getWallTimeStatus({
 *   parts: { year: 2024, month: 3, day: 10, hour: 2, minute: 30 },
 *   timeZone: "America/New_York",
 * }); // "skipped"
 */
export function getWallTimeStatus({
    parts,
    timeZone,
}: GetWallTimeStatusArgumentsType): WallTimeStatusType | undefined {
    const zone = assertTimeZoneName({
        functionName: "getWallTimeStatus",
        timeZone,
        argumentName: "timeZone",
    });
    assertPartsObject({ functionName: "getWallTimeStatus", parts });
    const complete = readValidatedParts(parts);
    if (complete === undefined) return undefined;

    const { matches, candidates } = findWallTimeInstants({
        parts: complete,
        timeZone: zone,
    });
    if (candidates.every((instant) => dateFromInstant(instant) === undefined)) {
        return undefined;
    }

    if (matches.length === 0) return "skipped";

    return matches.length > 1 ? "repeated" : "valid";
}
