import type { PartitionByArgumentsType } from "./partition-by.type.js";

/**
 * Places each item in the array of the first predicate that accepts it.
 *
 * The result has one array per predicate, in that order, then a last array for
 * the items no predicate accepts. With no predicates the result is one array
 * holding every item. An empty array gives all-empty arrays of that length.
 * Predicates are tried from first to last, each called with the item, its index
 * and the array, and the rest are not called for an item once one accepts it.
 * Every item lands in exactly one array, and each array keeps the original
 * order. A truthy result counts. The arrays are new and the input is not
 * mutated.
 *
 * @decision An item goes to the first predicate that accepts it, and later predicates are not called for it.
 * @example
 * partitionBy({
 *     array: [1, 5, 10, 20],
 *     predicates: [(item) => item < 3, (item) => item < 15],
 * }) // [[1], [5, 10], [20]]
 * @see {@link partition} Sorts into two arrays with one predicate.
 */
export function partitionBy<Item>({
    array,
    predicates,
}: PartitionByArgumentsType<Item>): Item[][] {
    const groups: Item[][] = Array.from(
        { length: predicates.length + 1 },
        () => [],
    );

    array.forEach((item, index) => {
        const match = predicates.findIndex((predicate) =>
            predicate(item, index, array),
        );
        groups[match === -1 ? predicates.length : match]?.push(item);
    });

    return groups;
}
