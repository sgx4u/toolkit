import type { PointType } from "./separate-nodes.type.js";

/** Passes of pushing before the whole layer is stretched. */
const PASSES_PER_STRETCH = 50;

/** How much the layer grows when pushing alone does not separate it. */
const STRETCH = 1.15;

/**
 * Moves nodes apart until no two boxes touch, keeping the picture as it is
 * where nothing overlaps.
 */
export function separateNodes(
    points: readonly PointType[],
    box: { width: number; height: number },
): PointType[] {
    // A position that is not a number would never come apart.
    const moved = points.map(({ x, y }) => ({
        x: Number.isFinite(x) ? x : 0,
        y: Number.isFinite(y) ? y : 0,
    }));
    while (!pushApart(moved, box)) {
        for (const point of moved) {
            point.x *= STRETCH;
            point.y *= STRETCH;
        }
    }

    return moved;
}

/** Pushes close pairs apart for a number of passes. */
function pushApart(
    points: PointType[],
    box: { width: number; height: number },
): boolean {
    for (let pass = 0; pass < PASSES_PER_STRETCH; pass += 1) {
        let hasMoved = false;
        for (const [index, right] of points.entries()) {
            for (const left of points.slice(0, index)) {
                hasMoved = pushPair(left, right, box) || hasMoved;
            }
        }

        if (!hasMoved) {
            return true;
        }
    }

    return false;
}

/** Pushes two boxes apart if they touch, and says whether they did. */
function pushPair(
    left: PointType,
    right: PointType,
    box: { width: number; height: number },
): boolean {
    const missingX = box.width - Math.abs(right.x - left.x);
    const missingY = box.height - Math.abs(right.y - left.y);
    if (missingX <= 0 || missingY <= 0) {
        return false;
    }

    const axis = missingX < missingY ? "x" : "y";
    // One unit more than needed, so rounding cannot bring the pair back together.
    const step = (Math.min(missingX, missingY) + 1) / 2;
    const direction = right[axis] < left[axis] ? -1 : 1;

    left[axis] -= step * direction;
    right[axis] += step * direction;

    return true;
}
