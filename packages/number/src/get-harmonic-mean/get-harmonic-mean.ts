import type { GetHarmonicMeanArgumentsType } from "./get-harmonic-mean.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { findExtent, readNumbers } from "../utils/numbers.util.js";

/**
 * Returns the harmonic mean of the numbers in an array.
 *
 * The mean is the count divided by the sum of the reciprocals. An empty array
 * has no mean and gives `undefined`, as {@link getMean} does. A negative value
 * has no harmonic mean in this package and gives `undefined`. A zero gives
 * `0`, the limit of the mean as a value approaches zero. A one-item array
 * gives that item, and the mean always lies between the smallest and largest
 * value. The input is not mutated.
 *
 * @returns The harmonic mean, or `undefined` when there is no mean.
 * @example
 * getHarmonicMean([1, 2, 4]) // 1.7142857142857142
 * getHarmonicMean({ array: [{ n: 1 }, { n: 3 }], by: "n" }) // 1.5
 * getHarmonicMean([]) // undefined
 * getHarmonicMean([1, 0, 4]) // 0
 * getHarmonicMean([-1, 2]) // undefined
 * @see {@link getMean} Returns the arithmetic mean.
 * @see {@link getGeometricMean} Returns the geometric mean.
 */
export function getHarmonicMean(array: readonly number[]): number | undefined;
export function getHarmonicMean<Item>(
    getHarmonicMeanArguments: GetHarmonicMeanArgumentsType<Item>,
): number | undefined;
export function getHarmonicMean<Item>(
    input: readonly number[] | GetHarmonicMeanArgumentsType<Item>,
): number | undefined {
    const source =
        readArrayArguments<GetHarmonicMeanArgumentsType<Item>>(input);
    if (source.array.length === 0) return undefined;

    const numbers = readNumbers(source);
    const { smallest, largest } = findExtent(numbers);
    if (smallest < 0) return undefined;
    if (smallest === 0) return 0;

    let reciprocalTotal = 0;
    for (const number of numbers) reciprocalTotal += 1 / number;

    // Rounding can put the mean just outside the values, so a one-item or
    // all-equal array would not give its item back.
    return Math.min(
        Math.max(numbers.length / reciprocalTotal, smallest),
        largest,
    );
}
