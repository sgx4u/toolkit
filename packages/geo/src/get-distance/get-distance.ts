import { earthRadius } from "../constants/earth.constants.js";
import { readCoordinate } from "../utils/assert.util.js";
import { getGeodesicLength } from "../utils/geodesic.util.js";
import { getAngle } from "../utils/sphere.util.js";
import { fromMeters } from "../utils/unit.util.js";
import type { GetDistanceArgumentsType } from "./get-distance.type.js";

/**
 * Measures the shortest distance between two places over the surface of the
 * earth.
 *
 * The default is the great-circle distance by the haversine formula on a
 * sphere, which is off by at most about 0.6%. With `accurate`, it is measured
 * on the WGS 84 ellipsoid by Karney's method, which also answers for places on
 * opposite sides of the earth.
 *
 * @throws {RangeError} When a latitude is not from -90 to 90 or a longitude is
 * not finite.
 * @example
 * getDistance({ from: { latitude: 51.4775, longitude: -0.4614 }, to: { latitude: 40.6413, longitude: -73.7781 }, unit: "kilometer" }) // 5539.29427483737
 * getDistance({ from: { latitude: 0, longitude: 0 }, to: { latitude: 0, longitude: 1 }, accurate: true }) // 111319.49079327357
 * @see {@link getPathLength} Adds up the distances along a path.
 * @see {@link getBearing} Gives the direction.
 */
export function getDistance({
    from,
    to,
    unit = "meter",
    accurate = false,
}: GetDistanceArgumentsType): number {
    const functionName = "getDistance";
    const start = readCoordinate(from, { functionName, argument: "from" });
    const end = readCoordinate(to, { functionName, argument: "to" });
    const meters = accurate
        ? getGeodesicLength(start, end)
        : getAngle(start, end) * earthRadius;

    return fromMeters(meters, unit);
}
