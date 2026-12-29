import type { DownsampleSeriesArgumentsType } from "./downsample-series.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { numberError } from "../utils/number.util.js";

/**
 * Keeps `count` points of a series that still draw its shape, for a chart.
 *
 * It is the largest triangle three buckets method. The first and last points
 * are kept. The points between them are split into `count - 2` buckets of
 * nearly equal length, and each bucket gives the one point that makes the
 * largest triangle with the point kept before it and the average of the next
 * bucket. A single peak or dip on a level stretch is kept this way. Of peaks
 * and dips that stand close, in one bucket or in neighbouring ones, some can be
 * dropped. The kept points are the original items, in their order. An array of
 * `count` points or fewer comes back as a copy.
 *
 * The points must be in ascending order of `x`, and `x` and `y` must be finite
 * numbers. The input is not mutated.
 *
 * @throws {@link RangeError} When `count` is not a whole number of at least 2.
 * @example
 * downsampleSeries({ array: [[0, 0], [1, 1], [2, 9], [3, 1], [4, 0]], x: 0, y: 1, count: 3 })
 * // [[0, 0], [2, 9], [4, 0]]
 * @see {@link binItems} Counts values in ranges instead of keeping points.
 */
export function downsampleSeries<Item>({
    array,
    x,
    y,
    count,
}: DownsampleSeriesArgumentsType<Item>): Item[] {
    if (!Number.isInteger(count) || count < 2) {
        throw numberError(
            {
                functionName: "downsampleSeries",
                name: "count",
                value: count,
            },
            "a whole number of at least 2",
        );
    }
    if (array.length <= count) return [...array];

    const horizontal = array.map(resolveIteratee(x));
    const vertical = array.map(resolveIteratee(y));
    const bucketCount = count - 2;
    const innerLength = array.length - 2;
    // Bucket `index` starts here; the one after the last holds the last point.
    const startOfBucket = (index: number): number =>
        index > bucketCount
            ? array.length
            : Math.floor((index * innerLength) / bucketCount) + 1;

    const kept = [array[0] as Item];
    let previous = 0;
    for (let bucket = 0; bucket < bucketCount; bucket += 1) {
        const start = startOfBucket(bucket);
        const end = startOfBucket(bucket + 1);
        previous = findLargestTriangle({
            horizontal,
            vertical,
            previous,
            start,
            end,
            nextEnd: startOfBucket(bucket + 2),
        });
        kept.push(array[previous] as Item);
    }

    kept.push(array[array.length - 1] as Item);

    return kept;
}

/**
 * Returns the index in `[start, end)` whose point makes the largest triangle
 * with the point at `previous` and the average point of `[end, nextEnd)`.
 */
function findLargestTriangle({
    horizontal,
    vertical,
    previous,
    start,
    end,
    nextEnd,
}: {
    horizontal: readonly number[];
    vertical: readonly number[];
    previous: number;
    start: number;
    end: number;
    nextEnd: number;
}): number {
    let sumX = 0;
    let sumY = 0;
    for (let index = end; index < nextEnd; index += 1) {
        sumX += horizontal[index] as number;
        sumY += vertical[index] as number;
    }

    const previousX = horizontal[previous] as number;
    const previousY = vertical[previous] as number;
    const towardNextX = previousX - sumX / (nextEnd - end);
    const towardNextY = sumY / (nextEnd - end) - previousY;
    let largestIndex = start;
    let largestArea = -1;
    for (let index = start; index < end; index += 1) {
        // Twice the area, which orders the points the same way.
        const area = Math.abs(
            towardNextX * ((vertical[index] as number) - previousY) -
                (previousX - (horizontal[index] as number)) * towardNextY,
        );
        if (area > largestArea) {
            largestArea = area;
            largestIndex = index;
        }
    }

    return largestIndex;
}
