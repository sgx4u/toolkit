import { getCombinations } from "../get-combinations/get-combinations.js";
import { readArray } from "../utils/argument-record.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns every unordered pair, in lexicographic index order.
 *
 * This is the combinations of size 2. Fewer than two items returns `[]`.
 * A value that is not an array returns `undefined`. The input is not
 * mutated. Each pair is a new tuple. The whole result is built at once, so
 * an array of more than 1,414 items, which has more than 1,000,000 pairs,
 * throws instead.
 *
 * @throws {@link RangeError} When the result would have more than 1,000,000 pairs.
 */
export function getPairs<Item>(array: readonly Item[]): Array<[Item, Item]>;
export function getPairs(input: unknown): Array<[unknown, unknown]> | undefined;
export function getPairs(
    input: unknown,
): Array<[unknown, unknown]> | undefined {
    const array = readArray(input);
    if (array === undefined) return undefined;

    assertResultCount({
        functionName: "getPairs",
        name: "array",
        received: array,
        count: (array.length * (array.length - 1)) / 2,
        results: "pairs",
    });

    const combinations = getCombinations({ array, size: 2 }) as unknown[][];

    const pairs: Array<[unknown, unknown]> = [];
    for (const combination of combinations) {
        pairs.push([combination[0] as unknown, combination[1] as unknown]);
    }

    return pairs;
}
