import { readCoordinate } from "../utils/assert.util.js";
import { getAngle, getAzimuth, travel } from "../utils/sphere.util.js";
import type { CoordinateType } from "../types/geo.type.js";
import type { GetIntermediatePointArgumentsType } from "./get-intermediate-point.type.js";

/**
 * Gives the place a share of the way along the great circle from one place to
 * another, as for a marker that moves between them.
 *
 * For two places on exactly opposite sides of the earth every great circle is
 * as short, and one of them is taken.
 *
 * @throws {RangeError} When a place is not a coordinate or `fraction` is not
 * from 0 to 1.
 * @example
 * getIntermediatePoint({ from: { latitude: 51.4775, longitude: -0.4614 }, to: { latitude: 40.6413, longitude: -73.7781 }, fraction: 0.25 }) // { latitude: 53.64019505283849, longitude: -20.709540361869298 }
 * @see {@link getMidpoint} Gives the halfway place.
 * @see {@link getPointAlongPath} Does the same along a path, by distance.
 */
export function getIntermediatePoint({
    from,
    to,
    fraction,
}: GetIntermediatePointArgumentsType): CoordinateType {
    const functionName = "getIntermediatePoint";
    const start = readCoordinate(from, { functionName, argument: "from" });
    const end = readCoordinate(to, { functionName, argument: "to" });
    if (!(fraction >= 0 && fraction <= 1)) {
        throw new RangeError(
            `${functionName}: fraction must be from 0 to 1, received ${String(fraction)}`,
        );
    }
    if (fraction === 0) return start;
    if (fraction === 1) return end;

    return travel(start, {
        bearing: getAzimuth(start, end),
        angle: getAngle(start, end) * fraction,
    });
}
