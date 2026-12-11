import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import type { GetDifferenceArgumentsType } from "./get-difference.type.js";
import { createMembership } from "../utils/equality.util.js";
import { resolveEquals } from "../utils/equality.util.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import {
    readArray,
    readArrayList,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/** One way to decide that two items are the same. */
type ItemComparisonType<Item> =
    | {
          kind: "key";
          read: (item: Item, index: number, array: readonly Item[]) => unknown;
      }
    | { kind: "equals"; equals: EqualsType<Item> };

/**
 * Keeps unique items from `array` that appear in none of `others`.
 *
 * Order is first-seen in `array`. An empty `others` list returns the unique
 * items of `array`. `by` wins over `equals`. The stored value is the
 * original item from `array`.
 *
 * @returns The difference, or `undefined` when `array` or `others` is not an array of the required shape.
 * @throws {@link TypeError} When `by` is present and is not an iteratee, or when `by` is omitted and `equals` is not a function.
 */
export function getDifference<Item>(
    getDifferenceArguments: GetDifferenceArgumentsType<Item>,
): Item[] | undefined;
export function getDifference(
    getDifferenceArguments: unknown,
): unknown[] | undefined;
export function getDifference(
    getDifferenceArguments: unknown,
): unknown[] | undefined {
    const resolved = readArgumentRecord<GetDifferenceArgumentsType<unknown>>(
        getDifferenceArguments,
    );
    if (resolved === undefined) return undefined;

    const comparison = readComparison<unknown>({
        by: resolved.by,
        equals: resolved.equals,
    });
    const array = readArray<unknown>(resolved.array);
    const others = readArrayList<unknown>(resolved.others);
    if (array === undefined || others === undefined) return undefined;
    if (comparison.kind === "key") {
        return differenceByKey({ array, others, read: comparison.read });
    }

    return differenceByEquals({ array, others, equals: comparison.equals });
}

/**
 * Resolves `by` or `equals`. `by` wins.
 *
 * @param equals - An optional comparer, used only when `by` is omitted.
 * @throws {@link TypeError} When the selected option has the wrong type.
 */
function readComparison<Item>({
    by,
    equals,
}: {
    by: unknown;
    equals: unknown;
}): ItemComparisonType<Item> {
    if (by !== undefined) {
        assertIteratee({
            functionName: "getDifference",
            name: "by",
            value: by,
        });
        return { kind: "key", read: resolveIteratee(by as IterateeType<Item>) };
    }

    return {
        kind: "equals",
        equals: resolveEquals(
            equals as EqualsType<Item> | undefined,
            "getDifference",
        ),
    };
}

function differenceByKey<Item>({
    array,
    others,
    read,
}: {
    array: readonly Item[];
    others: readonly (readonly Item[])[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): Item[] {
    const excluded = new Set<unknown>();
    for (let arrayIndex = 0; arrayIndex < others.length; arrayIndex += 1) {
        const other = others[arrayIndex] as readonly Item[];
        for (let index = 0; index < other.length; index += 1) {
            excluded.add(read(other[index] as Item, index, other));
        }
    }

    const seen = new Set<unknown>();
    const result: Item[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const key = read(item, index, array);
        if (excluded.has(key) || seen.has(key)) {
            continue;
        }

        seen.add(key);
        result.push(item);
    }

    return result;
}

function differenceByEquals<Item>({
    array,
    others,
    equals,
}: {
    array: readonly Item[];
    others: readonly (readonly Item[])[];
    equals: EqualsType<Item>;
}): Item[] {
    const excluded = createMembership(equals, true);
    for (let arrayIndex = 0; arrayIndex < others.length; arrayIndex += 1) {
        const other = others[arrayIndex] as readonly Item[];
        for (let index = 0; index < other.length; index += 1) {
            excluded.add(other[index] as Item);
        }
    }

    const seen = createMembership(equals);
    const result: Item[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        if (excluded.has(item) || seen.has(item)) {
            continue;
        }

        seen.add(item);
        result.push(item);
    }

    return result;
}
