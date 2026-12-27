import type { NumberSourceType } from "../types/number-source.type.js";
import { resolveIteratee } from "./iteratee.util.js";

/**
 * Reads one number from each item.
 *
 * Without `by` the items are the numbers, and the array itself comes back. With
 * `by` each number is read by property key or function.
 *
 * @example
 * readNumbers({ array: [{ n: 1 }, { n: 2 }], by: "n" }) // [1, 2]
 */
export function readNumbers<Item>(
    source: NumberSourceType<Item>,
): readonly number[] {
    // A key type over `Item` can not narrow the union, so each side is named.
    if (source.by === undefined) {
        return source.array as readonly number[];
    }

    return (source.array as readonly Item[]).map(resolveIteratee(source.by));
}

/** The smallest and the largest of `numbers`, of which there is at least one. */
export function findExtent(numbers: readonly number[]): {
    smallest: number;
    largest: number;
} {
    let smallest = Infinity;
    let largest = -Infinity;
    for (const number of numbers) {
        smallest = Math.min(smallest, number);
        largest = Math.max(largest, number);
    }

    return { smallest, largest };
}

/**
 * A sorted copy of `numbers`. A typed array sorts by value with no comparator,
 * which is several times faster on a long list.
 */
export function sortNumbers(numbers: readonly number[]): Float64Array {
    return Float64Array.from(numbers).sort();
}

/**
 * The number at `percentile`, from 0 through 100, of a sorted list that is not
 * empty, interpolated between the two numbers around its rank.
 */
export function interpolatePercentile(
    sorted: Float64Array,
    percentile: number,
): number {
    const rank = (percentile * (sorted.length - 1)) / 100;
    const lowerIndex = Math.floor(rank);
    const lower = sorted[lowerIndex]!;
    if (lowerIndex === rank) return lower;

    return lower + (sorted[lowerIndex + 1]! - lower) * (rank - lowerIndex);
}
