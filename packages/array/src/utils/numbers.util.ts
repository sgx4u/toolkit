import type { NumberSourceType } from "../types/number-source.type.js";
import { resolveIteratee } from "./iteratee.util.js";

/**
 * Reads one number from each item into a new array.
 *
 * Without `by` the items are the numbers. With `by` each number is read by
 * property key or function.
 *
 * @decision Without `by` the numbers are copied, so the caller can sort the result in place without changing the source.
 * @example
 * readNumbers({ array: [{ n: 1 }, { n: 2 }], by: "n" }) // [1, 2]
 */
export function readNumbers<Item>(source: NumberSourceType<Item>): number[] {
    if (source.by === undefined) return [...source.array];

    return source.array.map(resolveIteratee(source.by));
}
