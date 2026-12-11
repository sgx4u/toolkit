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
import { assertResultCount } from "../utils/result-limit.util.js";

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
 * weight. With replacement, weights stay, the same item can repeat, and a
 * `count` above 1,000,000 throws.
 *
 * The input array is not mutated. A value that is not an arguments object, or
 * whose `array` is not an array, returns `undefined`.
 *
 * @returns A new array of `count` items, or `undefined` when there is no positive weight or `array` is not an array.
 * @throws {@link TypeError} When `weight` is not a property key or a function, when `count` is not a number, when `replacement` is not a boolean, when `seed` is not a number, or when `random` is present and is not a function.
 * @throws {@link RangeError} When a weight is not a finite number greater than or equal to 0, when `count` is not a finite integer greater than or equal to 0, when `count` exceeds the number of positively weighted items and `replacement` is false, when `seed` is not finite, when `random` returns a value outside `[0, 1)`, `NaN` included, or when `count` is above 1,000,000 and `replacement` is true.
 */
export function sampleWeighted<Item>(
    sampleWeightedArguments: SampleWeightedArgumentsType<Item>,
): Item[] | undefined;
export function sampleWeighted(input: unknown): unknown[] | undefined;
export function sampleWeighted(input: unknown): unknown[] | undefined {
    const sampleWeightedArguments =
        readArgumentRecord<SampleWeightedArgumentsType<unknown>>(input);
    if (sampleWeightedArguments === undefined) return undefined;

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
    const array = readArray(sampleWeightedArguments.array);
    if (array === undefined) return undefined;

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

    // Without replacement, `count` is already bounded by the weights above.
    // Checked last, so the documented `undefined` and weight errors win.
    assertResultCount({
        functionName: "sampleWeighted",
        name: "count",
        received: count,
        count: replacement ? count : 0,
        results: "items",
    });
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
 * Keeps the weights in a Fenwick tree, so each draw and each removal costs
 * O(log n) instead of a walk over every weight. A draw picks the first item
 * whose running total passes `random() * total`.
 *
 * Tree nodes add weights of very different sizes, and `1e20 + 1` is `1e20`,
 * so removing a huge weight can erase the small ones that shared its nodes.
 * When a removal shrinks the total below `2^-20` of the total at the last
 * build, the tree is rebuilt from the remaining weights, which bounds that
 * loss to about `2^-33` of the total. Even weights never trigger a rebuild.
 *
 * @param weights - Finite weights. At least `count` are greater than 0 when
 * `replacement` is false. Drawn items are set to 0 in place.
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
    const length = weights.length;
    let topStep = 1;
    while (topStep * 2 <= length) topStep *= 2;

    let built = buildTree(weights);
    const result: Item[] = [];
    for (let draw = 0; draw < count; draw += 1) {
        const total = prefixTotal({ tree: built.tree, position: length });
        const index = positiveIndexNear({
            weights,
            index: findPosition({
                tree: built.tree,
                topStep,
                target: random() * total,
            }),
        });
        result.push(array[index] as Item);
        if (replacement) continue;

        const removed = -(weights[index] as number) * built.scale;
        for (
            let position = index + 1;
            position <= length;
            position += position & -position
        ) {
            built.tree[position] = (built.tree[position] as number) + removed;
        }
        weights[index] = 0;
        if (total + removed < built.total * 2 ** -20) {
            built = buildTree(weights);
        }
    }

    return result;
}

/**
 * Finite weights can still add up to `Infinity`. In that case every weight
 * is divided by the largest one first, so every sum stays finite. A total
 * below `2^-969` is multiplied by `2^1000`, which is exact, so
 * `random() * total` keeps every bit and subnormal weights keep their odds.
 *
 * @param weights - Finite weights greater than or equal to 0.
 * @returns The tree, the scale applied to each weight, and the scaled total.
 */
function buildTree(weights: readonly number[]): {
    tree: Float64Array;
    scale: number;
    total: number;
} {
    const length = weights.length;
    let total = 0;
    let largest = 0;
    for (const weight of weights) {
        total += weight;
        if (weight > largest) largest = weight;
    }

    const scale = !Number.isFinite(total)
        ? 1 / largest
        : total < 2 ** -969
          ? 2 ** 1000
          : 1;
    // tree[position] sums the scaled weights of the 1-based positions
    // (position - lowest set bit of position, position].
    const tree = new Float64Array(length + 1);
    for (let position = 1; position <= length; position += 1) {
        tree[position] =
            (tree[position] as number) +
            (weights[position - 1] as number) * scale;
        const parent = position + (position & -position);
        if (parent <= length) {
            tree[parent] =
                (tree[parent] as number) + (tree[position] as number);
        }
    }

    return { tree, scale, total: prefixTotal({ tree, position: length }) };
}

/**
 * @returns The sum of the scaled weights at 1-based positions 1 through `position`.
 */
function prefixTotal({
    tree,
    position,
}: {
    tree: Float64Array;
    position: number;
}): number {
    let sum = 0;
    for (; position > 0; position -= position & -position) {
        sum += tree[position] as number;
    }

    return sum;
}

/**
 * @param topStep - The largest power of 2 that is at most the tree length.
 * @returns The 0-based index of the first item whose running total is greater than `target`.
 */
function findPosition({
    tree,
    topStep,
    target,
}: {
    tree: Float64Array;
    topStep: number;
    target: number;
}): number {
    let position = 0;
    let remaining = target;
    for (let step = topStep; step > 0; step = Math.floor(step / 2)) {
        const next = position + step;
        if (next < tree.length && (tree[next] as number) <= remaining) {
            position = next;
            remaining -= tree[next] as number;
        }
    }

    return position;
}

/**
 * Rounding in the tree, or a weight too small to survive scaling, can land
 * the search past the end or on an item with no weight left. The last item
 * that still has weight is drawn instead.
 *
 * @param weights - At least one is greater than 0.
 */
function positiveIndexNear({
    weights,
    index,
}: {
    weights: readonly number[];
    index: number;
}): number {
    if ((weights[index] ?? 0) > 0) return index;

    let last = weights.length - 1;
    while ((weights[last] as number) <= 0) last -= 1;

    return last;
}
