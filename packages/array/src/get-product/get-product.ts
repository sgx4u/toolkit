import type { GetProductArgumentsType } from "./get-product.type.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import { readFiniteNumbers } from "../utils/numbers.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns the product of the numbers in the array.
 *
 * An empty array returns `1`. Items are multiplied in order, so a product,
 * or a partial product on the way, past `Number.MAX_VALUE` gives `Infinity`
 * or `-Infinity`, not an error. A `0` anywhere still gives a signed zero, not
 * `NaN`. A value that is not an arguments object, or whose
 * `array` is not an array, returns `undefined`.
 *
 * A bare array is the same as `{ array }`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns The product, `1` for an empty array, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, or when an item or `by` result is not a finite number.
 */
export function getProduct<Item>(array: readonly Item[]): number | undefined;
export function getProduct<Item>(
    getProductArguments: GetProductArgumentsType<Item>,
): number | undefined;
export function getProduct(input: unknown): number | undefined;
export function getProduct(input: unknown): number | undefined {
    const getProductArguments =
        readArrayArguments<GetProductArgumentsType<unknown>>(input);
    if (getProductArguments === undefined) return undefined;

    if (getProductArguments.by !== undefined) {
        assertIteratee({
            functionName: "getProduct",
            name: "by",
            value: getProductArguments.by,
        });
    }

    const array = readArray(getProductArguments.array);
    if (array === undefined) return undefined;

    const samples = readFiniteNumbers({
        functionName: "getProduct",
        array,
        by: getProductArguments.by,
    });
    let product = 1;
    let negative = false;
    for (const sample of samples) {
        product *= sample.value;
        if (sample.value < 0 || Object.is(sample.value, -0)) {
            negative = !negative;
        }
    }

    // The items are finite, so `NaN` only comes from an overflow to
    // `Infinity` times `0`. The true product is then a signed zero.
    if (Number.isNaN(product)) return negative ? -0 : 0;

    return product;
}
