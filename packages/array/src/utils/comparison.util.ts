import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { createMembership, sameValueZero } from "./equality.util.js";
import type { MembershipType } from "./equality.util.js";
import { resolveIteratee } from "./iteratee.util.js";

/** How a function decides that two items are the same. */
export type ComparisonType<Item> = {
    /** Reads the keys that stand for the items of one array. */
    keysOf: (array: readonly Item[]) => readonly unknown[];
    /** Compares two keys. */
    equals: EqualsType<unknown>;
};

/** Equal keys found in a list of keys, numbered in first-seen order. */
export type KeyGroupsType = {
    /** The group number of the key at each position. */
    groupOf: number[];
    /** The position of the first key of each group. */
    firstPositions: number[];
    /** How many keys each group holds. */
    sizes: number[];
};

/**
 * Resolves the comparison of a function that takes `by` and `equals`.
 *
 * `by` wins: the keys it reads are compared with SameValueZero, and `equals` is
 * not used. Without `by`, the items are the keys.
 */
export function resolveComparison<Item>({
    by,
    equals = sameValueZero,
}: {
    by?: IterateeType<Item> | undefined;
    equals?: EqualsType<Item> | undefined;
}): ComparisonType<Item> {
    if (by === undefined) {
        return {
            keysOf: (array) => array,
            equals: equals as EqualsType<unknown>,
        };
    }

    const read = resolveIteratee(by);

    return { keysOf: (array) => array.map(read), equals: sameValueZero };
}

/**
 * Builds a membership holding every item of `items`. Pass
 * `membersAreLater: true` when `items` come from a later input than the items
 * passed to `has`.
 */
export function createMembershipFrom<Item>({
    items,
    equals,
    membersAreLater = false,
}: {
    items: readonly Item[];
    equals: EqualsType<Item>;
    membersAreLater?: boolean;
}): MembershipType<Item> {
    const membership = createMembership(equals, membersAreLater);
    for (const item of items) {
        membership.add(item);
    }

    return membership;
}

/**
 * Puts equal keys in one group. The default equality uses a `Map`, so the work
 * is linear; a custom `equals` compares a key with the first key of each group,
 * with the earlier key as `left`.
 */
export function groupEqualKeys({
    keys,
    equals,
}: {
    keys: readonly unknown[];
    equals: EqualsType<unknown>;
}): KeyGroupsType {
    const groupOf: number[] = [];
    const firstPositions: number[] = [];
    const sizes: number[] = [];
    const groupByKey = new Map<unknown, number>();
    const usesMap = equals === sameValueZero;

    for (let position = 0; position < keys.length; position += 1) {
        const key = keys[position];
        let group = usesMap
            ? groupByKey.get(key)
            : firstPositions.findIndex((first) =>
                  equals({ left: keys[first], right: key }),
              );
        if (group === undefined || group < 0) {
            group = firstPositions.length;
            firstPositions.push(position);
            if (usesMap) groupByKey.set(key, group);
        }

        sizes[group] = (sizes[group] ?? 0) + 1;
        groupOf.push(group);
    }

    return { groupOf, firstPositions, sizes };
}

/**
 * Pairs each item of `first` with the earliest equal item of `second` that no
 * earlier item took, so one match uses up one item on each side. The default
 * equality uses a `Map`, so the work is linear; a custom `equals` scans
 * `second`, with the item of `first` as `left`.
 *
 * @returns Which items of `first` and of `second` found a pair.
 */
export function pairItems<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): { firstPaired: boolean[]; secondPaired: boolean[] } {
    const firstPaired = first.map(() => false);
    const secondPaired = second.map(() => false);
    const findPair =
        equals === sameValueZero
            ? createValuePairFinder(second)
            : (item: Item): number | undefined => {
                  const index = second.findIndex(
                      (candidate, candidateIndex) =>
                          !secondPaired[candidateIndex] &&
                          equals({ left: item, right: candidate }),
                  );

                  return index < 0 ? undefined : index;
              };

    for (let index = 0; index < first.length; index += 1) {
        const pairIndex = findPair(first[index] as Item);
        if (pairIndex === undefined) continue;

        firstPaired[index] = true;
        secondPaired[pairIndex] = true;
    }

    return { firstPaired, secondPaired };
}

/** Takes the earliest index of `second` that holds a value, once each. */
function createValuePairFinder<Item>(
    second: readonly Item[],
): (item: Item) => number | undefined {
    // Indexes are stored latest first, so `pop` gives the earliest.
    const indexesByValue = new Map<Item, number[]>();
    for (let index = second.length - 1; index >= 0; index -= 1) {
        const value = second[index] as Item;
        const indexes = indexesByValue.get(value);
        if (indexes === undefined) {
            indexesByValue.set(value, [index]);
        } else {
            indexes.push(index);
        }
    }

    return (item) => indexesByValue.get(item)?.pop();
}
