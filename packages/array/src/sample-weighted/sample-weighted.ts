import type { SampleWeightedArgumentsType } from "./sample-weighted.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { describeReceived } from "@sgx4u/internal";
import { rangeError, typeError } from "../utils/errors.util.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { resolveRandom } from "../utils/random.util.js";

/**
 * Draws items with probability proportional to their weight.
 *
 * Each weight must be a finite number greater than or equal to 0. An item
 * whose weight is 0 is never drawn. When every weight is 0, including an
 * empty array, the result is `undefined` unless `count` is 0, which returns
 * an empty array.
 *
 * Without replacement, a drawn item's weight becomes 0 so it cannot be
 * drawn again. `count` may not exceed the number of items with a positive
 * weight. With replacement, weights stay and the same item can repeat.
 *
 * The input array is not mutated. A value that is not an arguments object, or
 * whose `array` is not an array, returns `undefined`.
 *
 * @returns A new array of `count` items, or `undefined` when there is no positive weight or `array` is not an array.
 * @throws {@link TypeError} When `weight` is not a property key or a function, when `count` is not a number, when `replacement` is not a boolean, when `seed` is not a number, or when `random` is present and is not a function.
 * @throws {@link RangeError} When a weight is not a finite number greater than or equal to 0, when `count` is not a finite integer greater than or equal to 0, when `count` exceeds the number of positively weighted items and `replacement` is false, when `seed` is not finite, or when `random` returns a value outside `[0, 1)`, `NaN` included.
 */
export function sampleWeighted<Item>(
    sampleWeightedArguments: SampleWeightedArgumentsType<Item>,
): Item[] | undefined;
export function sampleWeighted(input: unknown): unknown[] | undefined;
export function sampleWeighted(input: unknown): unknown[] | undefined {
    const sampleWeightedArguments =
        readArgumentRecord<SampleWeightedArgumentsType<unknown>>(input);
    if (sampleWeightedArguments === undefined) return undefined;

    const array = readArray(sampleWeightedArguments.array);
    if (array === undefined) return undefined;

    assertIteratee({
        functionName: "sampleWeighted",
        name: "weight",
        value: sampleWeightedArguments.weight,
    });
    const count =
        sampleWeightedArguments.count === undefined
            ? 1
            : assertNonNegativeInteger({
                  functionName: "sampleWeighted",
                  name: "count",
                  value: sampleWeightedArguments.count,
              });
    if (
        sampleWeightedArguments.replacement !== undefined &&
        typeof sampleWeightedArguments.replacement !== "boolean"
    ) {
        throw typeError({
            functionName: "sampleWeighted",
            name: "replacement",
            requirement: "a boolean",
            received: sampleWeightedArguments.replacement,
        });
    }

    const replacement = sampleWeightedArguments.replacement === true;
    const random = randomFrom(sampleWeightedArguments);
    const weights = readWeights({
        array,
        weight: sampleWeightedArguments.weight,
    });
    if (count === 0) return [];

    const positiveCount = countPositive(weights);
    if (positiveCount === 0) return undefined;
    if (!replacement && count > positiveCount) {
        throw rangeError({
            functionName: "sampleWeighted",
            name: "count",
            requirement: `less than or equal to the number of items with a positive weight (${positiveCount})`,
            received: count,
        });
    }

    return drawWeighted({ array, weights, count, replacement, random });
}

/**
 * @returns A function that returns numbers in `[0, 1)`.
 */
function randomFrom(sampleWeightedArguments: {
    random?: unknown;
    seed?: unknown;
}): () => number {
    const options: { random?: unknown; seed?: unknown } = {};
    if (sampleWeightedArguments.random !== undefined) {
        options.random = sampleWeightedArguments.random;
    }

    if (sampleWeightedArguments.seed !== undefined) {
        options.seed = sampleWeightedArguments.seed;
    }

    return resolveRandom({ functionName: "sampleWeighted", ...options });
}

/**
 * @param weight - A property key or a function. Already checked.
 * @throws {@link RangeError} When a weight is not finite or is negative.
 */
function readWeights<Item>({
    array,
    weight,
}: {
    array: readonly Item[];
    weight: IterateeType<Item, number>;
}): number[] {
    const read = resolveIteratee(weight);
    const weights: number[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const value = read(array[index] as Item, index, array);
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
            throw new RangeError(
                `sampleWeighted: expected "weight" to return a finite number greater than or equal to 0, but received ${describeReceived(value)}.`,
            );
        }

        weights.push(value);
    }

    return weights;
}

/**
 * @param weights - Finite weights greater than or equal to 0.
 */
function countPositive(weights: readonly number[]): number {
    let positiveCount = 0;
    for (const weight of weights) {
        if (weight > 0) {
            positiveCount += 1;
        }
    }

    return positiveCount;
}

/**
 * @param replacement - When true, weights are left unchanged.
 * @param random - A source of numbers in `[0, 1)`.
 * @returns The drawn items, in draw order.
 */
function drawWeighted<Item>({
    array,
    weights,
    count,
    replacement,
    random,
}: {
    array: readonly Item[];
    weights: number[];
    count: number;
    replacement: boolean;
    random: () => number;
}): Item[] {
    const result: Item[] = [];
    for (let draw = 0; draw < count; draw += 1) {
        const index = pickWeightedIndex({ weights, random });
        result.push(array[index] as Item);
        if (!replacement) {
            weights[index] = 0;
        }
    }

    return result;
}

/**
 * Picks an index with probability proportional to its current weight.
 *
 * Finite weights can still add up to `Infinity`. The target would then be
 * `Infinity` and the walk would always fall through to the last item, so in
 * that case every weight is divided by the largest one first.
 *
 * @param weights - Finite weights. At least one is greater than 0.
 * @param random - A source of numbers in `[0, 1)`.
 */
function pickWeightedIndex({
    weights,
    random,
}: {
    weights: readonly number[];
    random: () => number;
}): number {
    let total = 0;
    let largest = 0;
    for (const weight of weights) {
        total += weight;
        if (weight > largest) largest = weight;
    }

    const scale = Number.isFinite(total) ? 1 : 1 / largest;
    if (scale !== 1)
        total = weights.reduce((sum, weight) => sum + weight * scale, 0);

    const target = random() * total;
    let cumulative = 0;
    let lastPositive = 0;
    for (let index = 0; index < weights.length; index += 1) {
        const weight = (weights[index] as number) * scale;
        if (weight <= 0) {
            continue;
        }
        lastPositive = index;
        cumulative += weight;
        if (cumulative > target) return index;
    }

    return lastPositive;
}
