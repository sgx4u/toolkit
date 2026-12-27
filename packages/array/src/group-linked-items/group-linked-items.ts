import type { GroupLinkedItemsArgumentsType } from "./group-linked-items.type.js";

/**
 * Groups items that share at least one key, directly or through other items.
 *
 * Use it to merge contacts with the same email or phone, to build a thread from
 * message references, or to turn pairs that look alike into sets. When A and B
 * share an email, and B and C a phone, all three are one group. Every item is
 * in exactly one group, and an item that shares no key is a group of its own.
 * Groups follow the order of their first items, and items keep input order.
 * Keys are compared with SameValueZero. An empty array gives `[]`. The input is
 * not mutated.
 *
 * @returns The groups, each with at least one item.
 * @example
 * groupLinkedItems({
 *     array: [
 *         { id: 1, email: "ana@example.com", phone: "100" },
 *         { id: 2, email: "ben@example.com" },
 *         { id: 3, email: "a.silva@example.com", phone: "100" },
 *     ],
 *     keys: ({ email, phone }) => [email, phone],
 * }).map((group) => group.map(({ id }) => id))
 * // [[1, 3], [2]]
 * @see {@link groupBy} Puts each item in the group of its one key.
 * @see {@link findDuplicateItems} Returns the items that occur more than once.
 */
export function groupLinkedItems<Item>({
    array,
    keys,
}: GroupLinkedItemsArgumentsType<Item>): Item[][] {
    // Each index points to an earlier one of its group, and the first to itself.
    const parents = [...array.keys()];
    const indexByKey = new Map<unknown, number>();
    array.forEach((item, index) => {
        for (const key of keys(item, index, array)) {
            if (key === null || key === undefined) continue;

            const linked = indexByKey.get(key);
            if (linked === undefined) indexByKey.set(key, index);
            else joinGroups({ parents, left: linked, right: index });
        }
    });

    const groups = new Map<number, Item[]>();
    array.forEach((item, index) => {
        const first = findFirstIndex({ parents, index });
        const group = groups.get(first);
        if (group === undefined) groups.set(first, [item]);
        else group.push(item);
    });

    return [...groups.values()];
}

/** Makes the groups of two indexes one, led by the earlier first index. */
function joinGroups({
    parents,
    left,
    right,
}: {
    parents: number[];
    left: number;
    right: number;
}): void {
    const leftFirst = findFirstIndex({ parents, index: left });
    const rightFirst = findFirstIndex({ parents, index: right });
    parents[Math.max(leftFirst, rightFirst)] = Math.min(leftFirst, rightFirst);
}

/** Returns the first index of a group, and shortens the way to it. */
function findFirstIndex({
    parents,
    index,
}: {
    parents: number[];
    index: number;
}): number {
    let current = index;
    while (parents[current] !== current) {
        const next = parents[parents[current] as number] as number;
        parents[current] = next;
        current = next;
    }

    return current;
}
