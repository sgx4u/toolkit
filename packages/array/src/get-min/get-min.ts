import type { GetMinArgumentsType } from "./get-min.type.js";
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
 * Returns the item that is strictly smallest.
 *
 * Ties keep the earlier item: a candidate replaces the champion only when
 * `candidate < champion`. When `by` is set, that comparison uses the finite
 * numbers `by` returns, and the result is still the item. When `by` is
 * omitted, the items are compared with `<`. When an item is compared, even in a one-item array, and
 * that comparison throws (for a Symbol, or for an object with no
 * primitive value), that error propagates.
 *
 * An empty array returns `undefined`. A value that is not an array, and an
 * arguments object whose `array` is not an array, returns `undefined`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns The minimum item, or `undefined` when there is nothing to compare.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, when `by` is set and an item's number is not finite, when `by` is omitted and an item is not ordered against itself (`NaN`, an invalid `Date`, `undefined` or a hole), or, when `by` is omitted and comparing an item with `<` throws, even in a one-item array (for example for a Symbol), that error.
 * @example
 * getMin([3, 1, 2])
 * @example
 * getMin({ array: [{ n: 3 }, { n: 1 }], by: "n" })
 */
export function getMin<Item>(array: readonly Item[]): Item | undefined;
export function getMin<Item>(
    getMinArguments: GetMinArgumentsType<Item>,
): Item | undefined;
export function getMin(input: unknown): unknown;
export function getMin(input: unknown): unknown {
    const getMinArguments =
        readArrayArguments<GetMinArgumentsType<unknown>>(input);
    if (getMinArguments === undefined) return undefined;

    if (getMinArguments.by !== undefined) {
        assertIteratee({
            functionName: "getMin",
            name: "by",
            value: getMinArguments.by,
        });
    }

    const array = readArray(getMinArguments.array);
    if (array === undefined || array.length === 0) return undefined;
    if (getMinArguments.by === undefined) return minimumItem(array);

    const samples = readFiniteNumbers({
        functionName: "getMin",
        array,
        by: getMinArguments.by,
    });
    let champion = samples[0] as NumericSampleType<unknown>;

    for (let index = 1; index < samples.length; index += 1) {
        const candidate = samples[index] as NumericSampleType<unknown>;
        if (candidate.value < champion.value) {
            champion = candidate;
        }
    }

    return champion.item;
}

/**
 * @param array - A non-empty array.
 * @returns The first item that is strictly smallest under `<`.
 */
function minimumItem(array: readonly unknown[]): unknown {
    let champion = array[0] as unknown;
    assertOrderedItem({ functionName: "getMin", item: champion });
    for (let index = 1; index < array.length; index += 1) {
        const candidate = array[index] as unknown;
        assertOrderedItem({ functionName: "getMin", item: candidate });
        if (isLess({ candidate, champion })) {
            champion = candidate;
        }
    }

    return champion;
}

/**
 * @returns `true` when `candidate < champion`.
 */
function isLess({
    candidate,
    champion,
}: {
    candidate: unknown;
    champion: unknown;
}): boolean {
    return (candidate as number) < (champion as number);
}
