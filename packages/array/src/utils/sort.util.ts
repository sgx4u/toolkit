import type { IterateeType } from "../types/iteratee.type.js";
import type { SortKeyType, SortOptionsType } from "../types/sort.type.js";
import { resolveIteratee } from "./iteratee.util.js";

/** One key ready to use: how to read it from an item and how to order two. */
export type PreparedSortKeyType<Item> = {
    /** Reads the key value of an item. */
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
    /** Orders two key values by the key's direction, nulls and collator. */
    compare: (left: unknown, right: unknown) => number;
};

/** A key that reads the item itself. */
export function readItem<Item>(item: Item): Item {
    return item;
}

/**
 * Turns public sort keys into readers and comparers. A key's own options
 * override `options`; one that is `undefined` leaves the option of the call.
 *
 * Each key builds its own collator, so call this once per sort or search.
 *
 * @throws {@link RangeError} When a `locale` is not a valid language tag.
 */
export function prepareSortKeys<Item>(
    keys: readonly SortKeyType<Item>[],
    options: SortOptionsType,
): PreparedSortKeyType<Item>[] {
    return keys.map((key) => {
        if (typeof key === "object") {
            const { by, ...keyOptions } = key;
            const given = Object.entries(keyOptions).filter(
                ([, value]) => value !== undefined,
            );
            return prepareSortKey(by, {
                ...options,
                ...(Object.fromEntries(given) as SortOptionsType),
            });
        }

        return prepareSortKey(key, options);
    });
}

/** Reads every key of one item, in key order. */
export function readSortKeyValues<Item>(
    keys: readonly PreparedSortKeyType<Item>[],
    item: Item,
    index: number,
    array: readonly Item[],
): unknown[] {
    return keys.map((key) => key.read(item, index, array));
}

/** Orders two items by their key values: later keys only break ties. */
export function compareSortKeyValues<Item>(
    keys: readonly PreparedSortKeyType<Item>[],
    left: readonly unknown[],
    right: readonly unknown[],
): number {
    for (let index = 0; index < keys.length; index += 1) {
        const comparison = (keys[index] as PreparedSortKeyType<Item>).compare(
            left[index],
            right[index],
        );
        if (comparison !== 0) return comparison;
    }

    return 0;
}

/**
 * Prepares one key with its resolved options.
 *
 * @throws {@link RangeError} When `locale` is not a valid language tag.
 */
export function prepareSortKey<Item>(
    by: IterateeType<Item>,
    options: SortOptionsType,
): PreparedSortKeyType<Item> {
    return { read: resolveIteratee(by), compare: createCompare(options) };
}

/**
 * Orders two key values. `null`, `undefined`, `NaN` and invalid dates tie with
 * each other and go where `nulls` says, in both directions. The rest order by
 * kind (numbers and bigints, dates, booleans, then text) so a mix of kinds
 * never forms a cycle, and within a kind by value or collator.
 *
 * @decision An invalid `locale` throws the engine's own `RangeError` (`Invalid language tag: ...`) and is not wrapped in a package message, because the engine's message already names the tag.
 */
function createCompare({
    direction = "ascending",
    locale,
    numeric = false,
    sensitivity = "variant",
    nulls = "last",
}: SortOptionsType): (left: unknown, right: unknown) => number {
    const collator = new Intl.Collator(
        locale as string | string[] | undefined,
        {
            numeric,
            sensitivity,
        },
    );
    const sign = direction === "ascending" ? 1 : -1;

    return (left, right) => {
        const leftKind = readKind(left);
        const rightKind = readKind(right);
        if (leftKind === 0 || rightKind === 0) {
            if (leftKind === rightKind) return 0;

            return (leftKind === 0) === (nulls === "first") ? -1 : 1;
        }

        if (leftKind !== rightKind) return sign * (leftKind - rightKind);

        if (leftKind === 4) {
            return sign * collator.compare(String(left), String(right));
        }

        // Numbers, bigints, dates and booleans all compare with < and >.
        const leftValue = left as number;
        const rightValue = right as number;
        if (leftValue < rightValue) return -sign;

        return leftValue > rightValue ? sign : 0;
    };
}

/** 0: no order of its own, 1: number or bigint, 2: date, 3: boolean, 4: text. */
function readKind(value: unknown): 0 | 1 | 2 | 3 | 4 {
    if (value === null || value === undefined || value !== value) return 0;
    if (typeof value === "number" || typeof value === "bigint") return 1;
    if (typeof value === "boolean") return 3;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? 0 : 2;

    return 4;
}
