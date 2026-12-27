import { readCoordinate } from "../utils/assert.util.js";
import { getAzimuth } from "../utils/sphere.util.js";
import type { GetBearingArgumentsType } from "./get-bearing.type.js";

/**
 * Gives the compass direction to set out in from one place to reach another by
 * the shortest way.
 *
 * The result is in degrees from 0 up to 360, clockwise from north. It is the
 * bearing at the start: along a great circle it changes on the way. The same
 * coordinate twice gives 0. At a pole the bearing is counted from the meridian
 * of its longitude, so a pole written with two longitudes need not give 0.
 *
 * @throws {RangeError} When a latitude is not from -90 to 90 or a longitude is
 * not finite.
 * @example
 * getBearing({ from: { latitude: 0, longitude: 0 }, to: { latitude: 0, longitude: 10 } }) // 90
 * @see {@link getCompassDirection} Names the bearing.
 * @see {@link getDestinationPoint} Travels along a bearing.
 */
export function getBearing({ from, to }: GetBearingArgumentsType): number {
    const functionName = "getBearing";

    return getAzimuth(
        readCoordinate(from, { functionName, argument: "from" }),
        readCoordinate(to, { functionName, argument: "to" }),
    );
}
