import { readPath } from "../utils/assert.util.js";
import { getMeanCoordinate } from "../utils/sphere.util.js";
import type { CoordinateType } from "../types/geo.type.js";

/**
 * Gives the centre of some places: the mean of their directions from the
 * middle of the earth.
 *
 * It is right across the antimeridian and round a pole, where an average of
 * latitudes and longitudes is not. A place given twice counts twice. An empty
 * list, or places that cancel out such as two opposite ones, gives
 * `undefined`.
 *
 * @throws {RangeError} When a place is not a coordinate.
 * @example
 * getCenter([{ latitude: 0, longitude: 170 }, { latitude: 0, longitude: -170 }]) // { latitude: 0, longitude: 180 }
 * @see {@link getBoundingBox} Gives the box of the places.
 * @see {@link getMidpoint} Takes two places.
 */
export function getCenter(
    coordinates: readonly CoordinateType[],
): CoordinateType | undefined {
    const points = readPath(coordinates, {
        functionName: "getCenter",
        argument: "coordinates",
    });

    return points.length === 0 ? undefined : getMeanCoordinate(points);
}
