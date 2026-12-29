import type { GetRunningTotalsArgumentsType } from "./get-running-totals.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { readNumbers } from "../utils/numbers.util.js";

/**
 * Returns the running total after each number in an array.
 *
 * The result has one total per item, so the last total is the sum. An empty
 * array has no totals. The result is a new array, and the input is not mutated.
 *
 * @decision An empty array gives `[]`, where `getSum` gives `0`, because there is no total to report.
 * @example
 * getRunningTotals([1, 2, 3]) // [1, 3, 6]
 * getRunningTotals({ array: [{ n: 1 }, { n: 4 }], by: "n" }) // [1, 5]
 * getRunningTotals([]) // []
 * @see {@link getSum} Gives only the final total.
 */
export function getRunningTotals(array: readonly number[]): number[];
export function getRunningTotals<Item>(
    getRunningTotalsArguments: GetRunningTotalsArgumentsType<Item>,
): number[];
export function getRunningTotals<Item>(
    input: readonly number[] | GetRunningTotalsArgumentsType<Item>,
): number[] {
    const source =
        readArrayArguments<GetRunningTotalsArgumentsType<Item>>(input);
    let total = 0;

    return readNumbers(source).map((number) => (total += number));
}
