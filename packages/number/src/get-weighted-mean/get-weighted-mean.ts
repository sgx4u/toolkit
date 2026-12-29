import type {
    GetWeightedMeanArgumentsType,
    WeightedItemsType,
    WeightedNumbersType,
} from "./get-weighted-mean.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { numberError } from "../utils/number.util.js";

/**
 * Returns the weighted mean of the values in an array.
 *
 * The mean is the sum of each value times its weight, divided by the sum of
 * the weights. An item with weight `0` does not change the result. When the
 * weights add up to `0`, or the array is empty, there is no mean and the
 * result is `undefined`, as `getMean` gives for an empty array. Without
 * `value`, the items are the numbers. The input is not mutated.
 *
 * @throws {@link RangeError} When a weight is negative or not finite.
 * @example
 * getWeightedMean({ array: [1, 2, 3], weight: (item) => item }) // 2.3333333333333335
 * getWeightedMean({
 *     array: [{ n: 10, w: 1 }, { n: 20, w: 3 }],
 *     value: "n",
 *     weight: "w",
 * }) // 17.5
 * getWeightedMean({ array: [], weight: () => 1 }) // undefined
 * @see {@link getMean} Averages with equal weights.
 */
export function getWeightedMean(
    getWeightedMeanArguments: WeightedNumbersType,
): number | undefined;
export function getWeightedMean<Item>(
    getWeightedMeanArguments: WeightedItemsType<Item>,
): number | undefined;
// For arguments typed as the union, such as a wrapper passes on.
export function getWeightedMean<Item>(
    getWeightedMeanArguments: GetWeightedMeanArgumentsType<Item>,
): number | undefined;
export function getWeightedMean<Item>(
    getWeightedMeanArguments: GetWeightedMeanArgumentsType<Item>,
): number | undefined {
    const { array, weight, value } = getWeightedMeanArguments as {
        array: readonly Item[];
        weight: IterateeType<Item, number>;
        value?: IterateeType<Item, number>;
    };
    const readWeight = resolveIteratee(weight);
    const readValue =
        value === undefined
            ? (item: Item): number => item as number
            : resolveIteratee(value);
    let weightedTotal = 0;
    let totalWeight = 0;
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const itemWeight = readWeight(item, index, array);
        if (!(itemWeight >= 0 && itemWeight < Infinity)) {
            throw numberError(
                {
                    functionName: "getWeightedMean",
                    name: "each weight",
                    value: itemWeight,
                },
                "a finite number of at least 0",
            );
        }
        // Skipped, since `NaN * 0` is not 0.
        if (itemWeight === 0) continue;
        weightedTotal += readValue(item, index, array) * itemWeight;
        totalWeight += itemWeight;
    }

    if (!(totalWeight > 0 && totalWeight < Infinity)) return undefined;

    return weightedTotal / totalWeight;
}
