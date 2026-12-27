import type { GetProductArgumentsType } from "./get-product.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { readNumbers } from "../utils/numbers.util.js";

/**
 * Multiplies the numbers in an array.
 *
 * An empty array gives `1`, the empty product. The input is not mutated.
 *
 * @example
 * getProduct([2, 3, 4]) // 24
 * getProduct({ array: [{ n: 2 }, { n: 5 }], by: "n" }) // 10
 * getProduct([]) // 1
 * @see {@link getSum} Adds instead of multiplying.
 */
export function getProduct(array: readonly number[]): number;
export function getProduct<Item>(
    getProductArguments: GetProductArgumentsType<Item>,
): number;
export function getProduct<Item>(
    input: readonly number[] | GetProductArgumentsType<Item>,
): number {
    const source = readArrayArguments<GetProductArgumentsType<Item>>(input);

    let product = 1;
    for (const number of readNumbers(source)) {
        product *= number;
    }

    return product;
}
