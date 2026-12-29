import { earthRadius } from "../constants/earth.constants.js";
import { readCoordinate, readPath } from "../utils/assert.util.js";
import { getNearestOnSegment, getVectorAngle } from "../utils/segment.util.js";
import { toCoordinate, toVector } from "../utils/sphere.util.js";
import { fromMeters } from "../utils/unit.util.js";
import type {
    GetNearestPointOnPathArgumentsType,
    NearestPathPointType,
} from "./get-nearest-point-on-path.type.js";

/**
 * Finds the place on a path nearest to a given place, how far off it is and
 * how far along the path it lies.
 *
 * Use it to snap a driver to a route, or to see where someone left it. The
 * steps of the path are great-circle arcs. Of two equally near places, the one
 * earlier on the path wins. A path of one point gives that point. An empty
 * path gives `undefined`.
 *
 * @throws {RangeError} When the place or a point of the path is not a
 * coordinate.
 * @example
 * getNearestPointOnPath({ coordinate: { latitude: 1, longitude: 1 }, path: [{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 2 }], unit: "kilometer" }) // { coordinate: { latitude: 0, longitude: 1 }, distance: 111.19508023353289, segmentIndex: 0, distanceAlongPath: 111.1950802335329 }
 * @see {@link getPointAlongPath} Does the reverse: from a distance to a place.
 * @see {@link simplifyPath} Removes points a path does not need.
 */
export function getNearestPointOnPath({
    coordinate,
    path,
    unit = "meter",
}: GetNearestPointOnPathArgumentsType): NearestPathPointType | undefined {
    const functionName = "getNearestPointOnPath";
    const target = toVector(
        readCoordinate(coordinate, { functionName, argument: "coordinate" }),
    );
    const points = readPath(path, { functionName, argument: "path" });
    const [first] = points;
    if (!first) return undefined;
    let start = toVector(first);
    let nearest = {
        coordinate: first,
        angle: getVectorAngle(target, start),
        segmentIndex: 0,
        along: 0,
    };
    let travelled = 0;
    for (let index = 1; index < points.length; index += 1) {
        const end = toVector(points[index]!);
        const found = getNearestOnSegment(target, { start, end });
        // A tie keeps the earlier place.
        if (found.angle < nearest.angle - 1e-12) {
            nearest = {
                // The start of a step was already tried as the end of the last.
                coordinate:
                    found.point === end
                        ? points[index]!
                        : toCoordinate(found.point),
                angle: found.angle,
                segmentIndex: index - 1,
                along: travelled + getVectorAngle(start, found.point),
            };
        }

        travelled += getVectorAngle(start, end);
        start = end;
    }

    return {
        coordinate: nearest.coordinate,
        distance: fromMeters(nearest.angle * earthRadius, unit),
        segmentIndex: nearest.segmentIndex,
        distanceAlongPath: fromMeters(nearest.along * earthRadius, unit),
    };
}
