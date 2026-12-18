import type { ChunkArgumentsType } from "./chunk.type.js";
import { assertPositiveInteger } from "../utils/number.util.js";

/**
 * Splits an array into consecutive groups of `size` items.
 *
 * The last group holds the remainder when the length is not a multiple of
 * `size`, and a `size` at or above the length gives one group. An empty array
 * gives `[]`. The input is not mutated, and each group is a new array.
 *
 * @throws {@link RangeError} When `size` is not a positive integer.
 * @example
 * chunk({ array: [1, 2, 3, 4, 5], size: 2 }) // [[1, 2], [3, 4], [5]]
 * @see {@link chunkBy} Starts a new group where a key changes, not at a fixed size.
 */
export function chunk<Item>({
    array,
    size,
}: ChunkArgumentsType<Item>): Item[][] {
    assertPositiveInteger({ functionName: "chunk", name: "size", value: size });

    const groups: Item[][] = [];
    for (let start = 0; start < array.length; start += size) {
        groups.push(array.slice(start, start + size));
    }

    return groups;
}
