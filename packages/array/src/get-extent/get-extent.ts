import type { ExtentType, GetExtentArgumentsType } from "./get-extent.type.js";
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
 * Returns the first minimum item and the first maximum item.
 *
 * Ties keep the earlier item. When `by` is set, comparison uses the finite
 * numbers `by` returns and the result is still the items. When `by` is
 * omitted, the items are compared with `<` and `>`. When an item is compared,
 * even in a one-item array, and that comparison throws (for a Symbol, or for an object
 * with no primitive value), that error propagates.
 *
 * A bare array is the same as `{ array }`. An empty array returns
 * `undefined`. A value that is not an array, and an arguments object whose
 * `array` is not an array, returns `undefined`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns `{ min, max }`, or `undefined` when there is nothing to compare.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, when `by` is set and an item's number is not finite, when `by` is omitted and an item is not ordered against itself (`NaN`, an invalid `Date`, `undefined` or a hole), or, when `by` is omitted and comparing an item with `<` or `>` throws, even in a one-item array (for example for a Symbol), that error.
 */
export function getExtent<Item>(
    array: readonly Item[],
): ExtentType<Item> | undefined;
export function getExtent<Item>(
    getExtentArguments: GetExtentArgumentsType<Item>,
): ExtentType<Item> | undefined;
export function getExtent(input: unknown): ExtentType<unknown> | undefined;
export function getExtent(input: unknown): ExtentType<unknown> | undefined {
    const getExtentArguments =
        readArrayArguments<GetExtentArgumentsType<unknown>>(input);
    if (getExtentArguments === undefined) return undefined;

    if (getExtentArguments.by !== undefined) {
        assertIteratee({
            functionName: "getExtent",
            name: "by",
            value: getExtentArguments.by,
        });
    }

    const array = readArray(getExtentArguments.array);
    if (array === undefined || array.length === 0) return undefined;
    if (getExtentArguments.by === undefined) return extentOfItems(array);

    const samples = readFiniteNumbers({
        functionName: "getExtent",
        array,
        by: getExtentArguments.by,
    });
    const first = samples[0] as NumericSampleType<unknown>;

    let minimum = first;
    let maximum = first;
    for (let index = 1; index < samples.length; index += 1) {
        const candidate = samples[index] as NumericSampleType<unknown>;
        if (candidate.value < minimum.value) {
            minimum = candidate;
        }

        if (candidate.value > maximum.value) {
            maximum = candidate;
        }
    }

    return { min: minimum.item, max: maximum.item };
}

/**
 * @param array - A non-empty array.
 */
function extentOfItems(array: readonly unknown[]): ExtentType<unknown> {
    let minimum = array[0] as unknown;
    assertOrderedItem({ functionName: "getExtent", item: minimum });
    let maximum = minimum;
    for (let index = 1; index < array.length; index += 1) {
        const candidate = array[index] as unknown;
        assertOrderedItem({ functionName: "getExtent", item: candidate });
        if (isLess({ candidate, champion: minimum })) {
            minimum = candidate;
        }

        if (isGreater({ candidate, champion: maximum })) {
            maximum = candidate;
        }
    }

    return { min: minimum, max: maximum };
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
