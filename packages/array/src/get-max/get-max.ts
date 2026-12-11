import type { GetMaxArgumentsType } from "./get-max.type.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import { assertOrderedItem } from "../utils/ordered-item.util.js";
import {
    readFiniteNumbers,
    type NumericSampleType,
} from "../utils/numbers.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns the item that is strictly largest.
 *
 * Ties keep the earlier item: a candidate replaces the champion only when
 * `candidate > champion`. When `by` is set, that comparison uses the finite
 * numbers `by` returns, and the result is still the item. When `by` is
 * omitted, the items are compared with `>`. When an item is compared, even in a one-item array, and
 * that comparison throws (for a Symbol, or for an object with no
 * primitive value), that error propagates.
 *
 * An empty array returns `undefined`. A value that is not an array, and an
 * arguments object whose `array` is not an array, returns `undefined`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns The maximum item, or `undefined` when there is nothing to compare.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, when `by` is set and an item's number is not finite, when `by` is omitted and an item is not ordered against itself (`NaN`, an invalid `Date`, `undefined` or a hole), or, when `by` is omitted and comparing an item with `>` throws, even in a one-item array (for example for a Symbol), that error.
 * @example
 * getMax([3, 1, 2])
 * @example
 * getMax({ array: [{ n: 3 }, { n: 1 }], by: "n" })
 */
export function getMax<Item>(array: readonly Item[]): Item | undefined;
export function getMax<Item>(
    getMaxArguments: GetMaxArgumentsType<Item>,
): Item | undefined;
export function getMax(input: unknown): unknown;
export function getMax(input: unknown): unknown {
    const getMaxArguments =
        readArrayArguments<GetMaxArgumentsType<unknown>>(input);
    if (getMaxArguments === undefined) return undefined;

    if (getMaxArguments.by !== undefined) {
        assertIteratee({
            functionName: "getMax",
            name: "by",
            value: getMaxArguments.by,
        });
    }

    const array = readArray(getMaxArguments.array);
    if (array === undefined || array.length === 0) return undefined;
    if (getMaxArguments.by === undefined) return maximumItem(array);

    const samples = readFiniteNumbers({
        functionName: "getMax",
        array,
        by: getMaxArguments.by,
    });
    let champion = samples[0] as NumericSampleType<unknown>;

    for (let index = 1; index < samples.length; index += 1) {
        const candidate = samples[index] as NumericSampleType<unknown>;
        if (candidate.value > champion.value) {
            champion = candidate;
        }
    }

    return champion.item;
}

/**
 * @param array - A non-empty array.
 * @returns The first item that is strictly largest under `>`.
 */
function maximumItem(array: readonly unknown[]): unknown {
    let champion = array[0] as unknown;
    assertOrderedItem({ functionName: "getMax", item: champion });
    for (let index = 1; index < array.length; index += 1) {
        const candidate = array[index] as unknown;
        assertOrderedItem({ functionName: "getMax", item: candidate });
        if (isGreater({ candidate, champion })) {
            champion = candidate;
        }
    }

    return champion;
}

/**
 * @returns `true` when `candidate > champion`.
 */
function isGreater({
    candidate,
    champion,
}: {
    candidate: unknown;
    champion: unknown;
}): boolean {
    return (candidate as number) > (champion as number);
}
