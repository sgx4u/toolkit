import type { PartitionArgumentsType } from "./partition.type.js";

/**
 * Splits an array into the items that satisfy `predicate` and the items that do
 * not.
 *
 * An item the predicate accepts goes to the first array, and any other item to
 * the second. Every item lands in exactly one array, and both keep the original
 * order. When every item matches the second array is empty, and when none match
 * the first is. An empty array gives two empty arrays. A truthy result counts.
 * Both arrays are new and the input is not mutated.
 *
 * @example
 * partition({ array: [1, 2, 3, 4], predicate: (item) => item % 2 === 0 }) // [[2, 4], [1, 3]]
 * @see {@link partitionBy} Sorts into one array per predicate, plus a remainder.
 * @see {@link splitWhen} Splits once at the first match instead of sorting every item.
 * @see {@link distributeItems} Deals items into groups by weight.
 */
export function partition<Item>({
    array,
    predicate,
}: PartitionArgumentsType<Item>): [Item[], Item[]] {
    const matches: Item[] = [];
    const rest: Item[] = [];

    array.forEach((item, index) => {
        (predicate(item, index, array) ? matches : rest).push(item);
    });

    return [matches, rest];
}
