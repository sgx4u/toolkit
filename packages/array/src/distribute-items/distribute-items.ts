import type { DistributeItemsArgumentsType } from "./distribute-items.type.js";
import { replaceFirstHeapEntry } from "../utils/heap.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { assertPositiveInteger, numberError } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

type GroupHeadType = {
    /** Running total of the group. */
    total: number;
    /** Index of the group, used to break a tie. */
    index: number;
};

/**
 * Deals items into `groupCount` groups by always giving the next item to the
 * lightest group.
 *
 * Each item, in input order, goes to the group with the smallest total so far,
 * and to the first such group on a tie. Without `weight` every item weighs 1,
 * which deals them out in turn. Sorting the items by weight, largest first,
 * gives a more even split. The result always holds `groupCount` arrays, some
 * of which can be empty. An empty input gives that many empty arrays. The
 * input is not mutated, and each group is a new array.
 *
 * @throws {@link RangeError} When `groupCount` is not a positive integer, when the weight of an item is negative, `NaN` or `undefined`, or when the call would create more than 1,000,000 groups.
 * @example
 * distributeItems({ array: [1, 2, 3, 4, 5], groupCount: 2 }) // [[1, 3, 5], [2, 4]]
 * distributeItems({ array: [{ n: 5 }, { n: 1 }, { n: 1 }], groupCount: 2, weight: "n" }) // [[{ n: 5 }], [{ n: 1 }, { n: 1 }]]
 * @see {@link chunk} Splits into consecutive groups of a fixed size.
 * @see {@link partition} Splits by a predicate, not by weight.
 * @see {@link sampleWeighted} Draws items with probability proportional to weight.
 * @see {@link chunkByWeight} Keeps the order and limits the weight of each group.
 */
export function distributeItems<Item>({
    array,
    groupCount,
    weight,
}: DistributeItemsArgumentsType<Item>): Item[][] {
    assertPositiveInteger({
        functionName: "distributeItems",
        name: "groupCount",
        value: groupCount,
    });
    assertResultCount({ functionName: "distributeItems", count: groupCount });

    const groups: Item[][] = Array.from({ length: groupCount }, () => []);
    const heap: GroupHeadType[] = Array.from(
        { length: groupCount },
        (_, index) => ({ total: 0, index }),
    );
    const readWeight =
        weight === undefined ? undefined : resolveIteratee(weight);

    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const itemWeight =
            readWeight === undefined ? 1 : readWeight(item, index, array);
        if (!(itemWeight >= 0)) {
            throw numberError(
                {
                    functionName: "distributeItems",
                    name: `weight of item ${index}`,
                    value: itemWeight,
                },
                "a number of 0 or more",
            );
        }

        const lightest = heap[0] as GroupHeadType;
        (groups[lightest.index] as Item[]).push(item);
        lightest.total += itemWeight;
        replaceFirstHeapEntry(heap, lightest, compareGroupHeads);
    }

    return groups;
}

/** Orders groups from lightest to heaviest, and by index on a tie. */
function compareGroupHeads(left: GroupHeadType, right: GroupHeadType): number {
    return left.total - right.total || left.index - right.index;
}
