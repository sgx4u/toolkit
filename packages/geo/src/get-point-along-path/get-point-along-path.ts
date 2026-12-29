import { earthRadius } from "../constants/earth.constants.js";
import { readPath } from "../utils/assert.util.js";
import { getAngle, getAzimuth, travel } from "../utils/sphere.util.js";
import { toMeters } from "../utils/unit.util.js";
import type { CoordinateType } from "../types/geo.type.js";
import type {
    GetPointAlongPathArgumentsType,
    PathPointType,
} from "./get-point-along-path.type.js";

/**
 * How close, in radians, counts as at a point of the path: about 0.6 mm. It
 * takes up the rounding of the lengths added up to reach that point.
 */
const vertexTolerance = 1e-10;

/**
 * Gives the place at a distance from the start of a path, with the direction
 * of travel there.
 *
 * Use it to move a marker along a route or to place distance marks. A path of
 * one point gives that point with a bearing of 0. An empty path gives
 * `undefined`.
 *
 * @throws {RangeError} When a point of the path is not a coordinate or
 * `distance` is `NaN`.
 * @example
 * getPointAlongPath({ path: [{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 2 }], distance: 0 }) // { coordinate: { latitude: 0, longitude: 0 }, bearing: 90 }
 * @see {@link getPathLength} Gives the length of the whole path.
 * @see {@link getNearestPointOnPath} Does the reverse: from a place to a distance.
 */
export function getPointAlongPath({
    path,
    distance,
    unit = "meter",
}: GetPointAlongPathArgumentsType): PathPointType | undefined {
    const functionName = "getPointAlongPath";
    const points = readPath(path, { functionName, argument: "path" });
    if (Number.isNaN(distance)) {
        throw new RangeError(
            `${functionName}: distance must be a number, received ${distance}`,
        );
    }

    const [first] = points;
    if (!first) return undefined;
    let left = Math.max(0, toMeters(distance, unit) / earthRadius);
    let start = first;
    let last: { start: CoordinateType; end: CoordinateType } | undefined;
    for (let index = 1; index < points.length; index += 1) {
        const end = points[index]!;
        const angle = getAngle(start, end);
        if (angle <= vertexTolerance) continue;
        if (left < angle - vertexTolerance) {
            if (left <= vertexTolerance) {
                return { coordinate: start, bearing: getAzimuth(start, end) };
            }

            const coordinate = travel(start, {
                bearing: getAzimuth(start, end),
                angle: left,
            });

            return { coordinate, bearing: getAzimuth(coordinate, end) };
        }

        left -= angle;
        last = { start, end };
        start = end;
    }

    if (!last) return { coordinate: first, bearing: 0 };

    return {
        coordinate: last.end,
        bearing: (getAzimuth(last.end, last.start) + 180) % 360,
    };
}
