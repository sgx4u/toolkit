import { earthRadius } from "../constants/earth.constants.js";
import { readPath } from "../utils/assert.util.js";
import { getGeodesicLength } from "../utils/geodesic.util.js";
import { getAngle } from "../utils/sphere.util.js";
import { fromMeters } from "../utils/unit.util.js";
import type { GetPathLengthArgumentsType } from "./get-path-length.type.js";

/**
 * Adds up the distances between the points of a path, such as a recorded run.
 *
 * A path of fewer than two points has a length of 0. The distance of each step
 * is measured as by {@link getDistance}.
 *
 * @throws {RangeError} When a point of the path is not a coordinate.
 * @example
 * getPathLength({ path: [{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 }, { latitude: 1, longitude: 1 }], unit: "kilometer" }) // 222.3901604670658
 * @see {@link getDistance} Measures one step.
 * @see {@link getPointAlongPath} Finds the place at a distance along a path.
 */
export function getPathLength({
    path,
    unit = "meter",
    accurate = false,
}: GetPathLengthArgumentsType): number {
    const points = readPath(path, {
        functionName: "getPathLength",
        argument: "path",
    });
    let meters = 0;
    for (let index = 1; index < points.length; index += 1) {
        const start = points[index - 1]!;
        const end = points[index]!;
        meters += accurate
            ? getGeodesicLength(start, end)
            : getAngle(start, end) * earthRadius;
    }

    return fromMeters(meters, unit);
}
