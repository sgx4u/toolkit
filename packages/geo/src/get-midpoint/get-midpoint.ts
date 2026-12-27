import { readCoordinate } from "../utils/assert.util.js";
import { getAngle, getAzimuth, travel } from "../utils/sphere.util.js";
import type { CoordinateType } from "../types/geo.type.js";
import type { GetMidpointArgumentsType } from "./get-midpoint.type.js";

/**
 * Gives the place halfway along the great circle between two places.
 *
 * It is not the average of the two coordinates, which is wrong across the
 * antimeridian and far from the equator.
 *
 * @throws {RangeError} When a latitude is not from -90 to 90 or a longitude is
 * not finite.
 * @example
 * getMidpoint({ from: { latitude: -17, longitude: 178 }, to: { latitude: -14, longitude: -172 } }) // { latitude: -15.556342386418715, longitude: -176.96359755731916 }
 * @see {@link getIntermediatePoint} Gives any share of the way.
 * @see {@link getCenter} Gives the centre of many places.
 */
export function getMidpoint({
    from,
    to,
}: GetMidpointArgumentsType): CoordinateType {
    const functionName = "getMidpoint";
    const start = readCoordinate(from, { functionName, argument: "from" });
    const end = readCoordinate(to, { functionName, argument: "to" });

    return travel(start, {
        bearing: getAzimuth(start, end),
        angle: getAngle(start, end) / 2,
    });
}
