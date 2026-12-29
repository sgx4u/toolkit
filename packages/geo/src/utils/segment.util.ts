import type { VectorType } from "./sphere.util.js";

/** The point of a great-circle segment nearest to another point. */
export type SegmentPointType = {
    /**
     * The nearest point as a unit vector: the given `start` or `end` itself
     * when it is that end.
     */
    point: VectorType;
    /** Angle at the centre of the earth from the target to the point. */
    angle: number;
};

/** Finds the point of the shorter great-circle arc nearest to `target`. */
export function getNearestOnSegment(
    target: VectorType,
    { start, end }: { start: VectorType; end: VectorType },
): SegmentPointType {
    const normal = getNormal(start, end);
    if (normal) {
        const height = dot(target, normal);
        const foot: VectorType = [
            target[0] - height * normal[0],
            target[1] - height * normal[1],
            target[2] - height * normal[2],
        ];
        const length = getLength(foot);
        if (
            length > 1e-12 &&
            dot(cross(start, foot), normal) > 0 &&
            dot(cross(foot, end), normal) > 0
        ) {
            const point: VectorType = [
                foot[0] / length,
                foot[1] / length,
                foot[2] / length,
            ];

            return { point, angle: getVectorAngle(target, point) };
        }
    }

    const startAngle = getVectorAngle(target, start);
    const endAngle = getVectorAngle(target, end);

    return endAngle < startAngle
        ? { point: end, angle: endAngle }
        : { point: start, angle: startAngle };
}

/** The angle between two vectors, accurate for tiny and for wide angles. */
export function getVectorAngle(first: VectorType, second: VectorType): number {
    return Math.atan2(getLength(cross(first, second)), dot(first, second));
}

/**
 * The unit normal of the great circle through two points, or `undefined` when
 * they are the same point or opposite points.
 */
function getNormal(start: VectorType, end: VectorType): VectorType | undefined {
    // Same direction as start × end, without the rounding of a short segment.
    const normal = cross(
        [start[0] + end[0], start[1] + end[1], start[2] + end[2]],
        [end[0] - start[0], end[1] - start[1], end[2] - start[2]],
    );
    const length = getLength(normal);

    return length > 1e-12
        ? [normal[0] / length, normal[1] / length, normal[2] / length]
        : undefined;
}

/** The dot product of two vectors. */
function dot(first: VectorType, second: VectorType): number {
    return first[0] * second[0] + first[1] * second[1] + first[2] * second[2];
}

/**
 * The length of a vector. With `Math.hypot`, `simplifyPath` takes about half as
 * long again on a recorded track.
 */
function getLength([x, y, z]: VectorType): number {
    return Math.sqrt(x * x + y * y + z * z);
}

/** The cross product of two vectors. */
function cross(first: VectorType, second: VectorType): VectorType {
    return [
        first[1] * second[2] - first[2] * second[1],
        first[2] * second[0] - first[0] * second[2],
        first[0] * second[1] - first[1] * second[0],
    ];
}
