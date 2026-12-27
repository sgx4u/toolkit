import type { ChunkWhenArgumentsType } from "./chunk-when.type.js";

/**
 * Splits an array into groups of consecutive items, starting a new group where
 * `shouldSplit` is true for two neighbours.
 *
 * Use it for a rule that depends on the gap between two items, such as chat
 * messages more than five minutes apart. An array of one item gives one group
 * and an empty array gives `[]`, both without calling `shouldSplit`. The input
 * is not mutated, and each group is a new array.
 *
 * @example
 * chunkWhen({
 *     array: [1, 2, 10, 11, 30],
 *     shouldSplit: ({ previous, current }) => current - previous > 5,
 * })
 * // [[1, 2], [10, 11], [30]]
 * @see {@link chunkBy} Starts a new group where the key of one item changes.
 * @see {@link splitWhen} Splits once, at the first item that matches.
 */
export function chunkWhen<Item>({
    array,
    shouldSplit,
}: ChunkWhenArgumentsType<Item>): Item[][] {
    const groups: Item[][] = [];

    array.forEach((current, index) => {
        const group = groups[groups.length - 1];
        if (
            group === undefined ||
            shouldSplit({ previous: array[index - 1] as Item, current })
        ) {
            groups.push([current]);
        } else {
            group.push(current);
        }
    });

    return groups;
}
