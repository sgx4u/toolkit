import { earthRadius } from "../constants/earth.constants.js";
import { assertLength, readPath } from "../utils/assert.util.js";
import { getNearestOnSegment } from "../utils/segment.util.js";
import { toVector } from "../utils/sphere.util.js";
import type { VectorType } from "../utils/sphere.util.js";
import { toMeters } from "../utils/unit.util.js";
import type { CoordinateType } from "../types/geo.type.js";
import type { SimplifyPathArgumentsType } from "./simplify-path.type.js";

/**
 * Removes the points of a path that change its shape by less than a tolerance,
 * by the Douglas-Peucker method.
 *
 * The first and last points are kept, and no removed point is farther from the
 * result than `tolerance`. The result holds the same objects as the path, in
 * order, so their other fields stay. The path is not changed. It takes longer
 * the more points it has to keep.
 *
 * @throws {RangeError} When a point is not a coordinate or `tolerance` is not
 * a finite number of 0 or more.
 * @example
 * simplifyPath({ path: [{ latitude: 0, longitude: 0 }, { latitude: 0.00001, longitude: 1 }, { latitude: 0, longitude: 2 }], tolerance: 10 }) // [{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 2 }]
 * @see {@link encodePolyline} Writes the result compactly.
 */
export function simplifyPath<Item extends CoordinateType>({
    path,
    tolerance,
    unit = "meter",
}: SimplifyPathArgumentsType<Item>): Item[] {
    const functionName = "simplifyPath";
    const points = readPath(path, { functionName, argument: "path" }).map(
        toVector,
    );
    assertLength(tolerance, { functionName, argument: "tolerance" });
    const limit = toMeters(tolerance, unit) / earthRadius;
    const kept = new Set([0, path.length - 1]);
    const spans: [start: number, end: number][] = [[0, path.length - 1]];
    for (let span = spans.pop(); span; span = spans.pop()) {
        const [start, end] = span;
        const farthest = findFarthest(points, span);
        if (farthest.angle > limit) {
            kept.add(farthest.index);
            spans.push([start, farthest.index], [farthest.index, end]);
        }
    }

    return path.filter((_, index) => kept.has(index));
}

/**
 * The point between two others that is farthest from the arc joining them.
 * Among equals it takes the one nearest the middle: a track recorded at rest
 * repeats the same few places, and always splitting it at the first of them
 * takes many times as long.
 */
function findFarthest(
    points: VectorType[],
    [start, end]: [number, number],
): { index: number; angle: number } {
    const arc = { start: points[start]!, end: points[end]! };
    const middle = (start + end) / 2;
    let farthest = { index: start, angle: 0 };
    for (let index = start + 1; index < end; index += 1) {
        const { angle } = getNearestOnSegment(points[index]!, arc);
        const isNearerMiddle =
            Math.abs(index - middle) < Math.abs(farthest.index - middle);
        if (
            angle > farthest.angle ||
            (angle === farthest.angle && isNearerMiddle)
        ) {
            farthest = { index, angle };
        }
    }

    return farthest;
}
