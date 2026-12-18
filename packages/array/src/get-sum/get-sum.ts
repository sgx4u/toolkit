import type { GetSumArgumentsType } from "./get-sum.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { readNumbers } from "../utils/numbers.util.js";

/**
 * Adds up the numbers in an array.
 *
 * An empty array gives `0`. The input is not mutated.
 *
 * @example
 * getSum([1, 2, 3]) // 6
 * getSum({ array: [{ n: 1 }, { n: 2 }], by: "n" }) // 3
 * getSum([]) // 0
 * @see {@link getProduct} Multiplies instead of adding.
 * @see {@link getRunningTotals} Keeps every partial sum.
 * @see {@link getMean} Divides the sum by the count.
 */
export function getSum(array: readonly number[]): number;
export function getSum<Item>(
    getSumArguments: GetSumArgumentsType<Item>,
): number;
export function getSum<Item>(
    input: readonly number[] | GetSumArgumentsType<Item>,
): number {
    const source = readArrayArguments<GetSumArgumentsType<Item>>(input);

    let total = 0;
    for (const number of readNumbers(source)) {
        total += number;
    }

    return total;
}
