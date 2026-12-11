import type { EqualsType } from "../types/equals.type.js";
import { typeError } from "./errors.util.js";

/**
 * Returns the caller's equality function, or SameValueZero.
 *
 * @throws {@link TypeError} When `equals` is present and is not a function.
 */
export function resolveEquals<Item>(
    equals: EqualsType<Item> | undefined,
    functionName: string,
): EqualsType<Item> {
    if (equals === undefined) return sameValueZero;
    if (typeof equals !== "function") {
        throw typeError({
            functionName: functionName,
            name: "equals",
            requirement: "a function",
            received: equals,
        });
    }

    return equals;
}

/**
 * Fills a membership set from `array`.
 *
 * @param membersAreLater - `true` when `array` is a later input than the items passed to `has`, so `has` passes its item as `left`.
 */
export function membershipFrom<Item>({
    array,
    equals,
    membersAreLater = false,
}: {
    array: readonly Item[];
    equals: EqualsType<Item>;
    membersAreLater?: boolean;
}): MembershipType<Item> {
    const membership = createMembership(equals, membersAreLater);
    for (let index = 0; index < array.length; index += 1) {
        membership.add(array[index] as Item);
    }

    return membership;
}

/**
 * A set of items compared with `equals`.
 *
 * SameValueZero uses a native `Set`. Any other comparer walks a list,
 * because `Set` cannot take a custom equality function.
 */
export type MembershipType<Item> = {
    /** Whether an equal item was added. */
    has: (item: Item) => boolean;
    /** Records `item` when no equal item is already present. */
    add: (item: Item) => void;
};

/**
 * Drops duplicate items, keeping the first or last occurrence.
 *
 * The kept items stay in the order those occurrences appear. SameValueZero
 * uses a `Map`. Any other comparer walks the items seen so far.
 *
 * @param array - The source array. It is not mutated.
 * @returns A new array of the kept items.
 */
export function uniqueInOrder<Item>({
    array,
    equals,
    keep,
}: {
    array: readonly Item[];
    equals: EqualsType<Item>;
    keep: "first" | "last";
}): Item[] {
    if (equals === sameValueZero) return uniqueSameValueZero({ array, keep });

    return uniqueWithEquals({ array, equals, keep });
}

/**
 * Builds an empty membership set.
 *
 * `equals` always gets the item from the earlier input as `left`. Members
 * are compared with each other in the order they were added.
 *
 * @param equals - The comparer. Pass `sameValueZero` to use a native `Set`.
 * @param membersAreLater - `true` when the members come from a later input than the items passed to `has`.
 */
export function createMembership<Item>(
    equals: EqualsType<Item>,
    membersAreLater = false,
): MembershipType<Item> {
    if (equals === sameValueZero) {
        const items = new Set<Item>();
        return {
            has: (item: Item) => items.has(item),
            add: (item: Item) => {
                items.add(item);
            },
        };
    }

    const items: Item[] = [];
    return {
        has: (item: Item) =>
            items.some((candidate) =>
                membersAreLater
                    ? equals({ left: item, right: candidate })
                    : equals({ left: candidate, right: item }),
            ),
        add: (item: Item) => {
            if (
                !items.some((candidate) =>
                    equals({ left: candidate, right: item }),
                )
            ) {
                items.push(item);
            }
        },
    };
}

/**
 * SameValueZero equality.
 *
 * `NaN` equals `NaN`. `-0` equals `0`. Objects compare by reference.
 */
export function sameValueZero({
    left,
    right,
}: {
    left: unknown;
    right: unknown;
}): boolean {
    return (
        left === right ||
        (typeof left === "number" &&
            typeof right === "number" &&
            Number.isNaN(left) &&
            Number.isNaN(right))
    );
}

/**
 * @returns Unique items under SameValueZero.
 */
function uniqueSameValueZero<Item>({
    array,
    keep,
}: {
    array: readonly Item[];
    keep: "first" | "last";
}): Item[] {
    if (keep === "first") {
        const seen = new Set<Item>();
        const result: Item[] = [];
        for (let index = 0; index < array.length; index += 1) {
            const item = array[index] as Item;
            if (seen.has(item)) {
                continue;
            }

            seen.add(item);
            result.push(item);
        }

        return result;
    }

    const lastIndex = new Map<Item, number>();
    for (let index = 0; index < array.length; index += 1) {
        lastIndex.set(array[index] as Item, index);
    }

    const result: Item[] = [];
    for (let index = 0; index < array.length; index += 1) {
        if (lastIndex.get(array[index] as Item) === index) {
            result.push(array[index] as Item);
        }
    }

    return result;
}

function uniqueWithEquals<Item>({
    array,
    equals,
    keep,
}: {
    array: readonly Item[];
    equals: EqualsType<Item>;
    keep: "first" | "last";
}): Item[] {
    const kept: Item[] = [];
    const indexes: number[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        let groupIndex = -1;
        for (let candidate = 0; candidate < kept.length; candidate += 1) {
            if (equals({ left: kept[candidate] as Item, right: item })) {
                groupIndex = candidate;
                break;
            }
        }

        if (groupIndex === -1) {
            kept.push(item);
            indexes.push(index);
            continue;
        }

        if (keep === "last") {
            kept[groupIndex] = item;
            indexes[groupIndex] = index;
        }
    }

    if (keep === "first") return kept;

    const ordered = indexes.map((index, groupIndex) => ({
        index,
        item: kept[groupIndex] as Item,
    }));
    ordered.sort((left, right) => left.index - right.index);
    return ordered.map((entry) => entry.item);
}
