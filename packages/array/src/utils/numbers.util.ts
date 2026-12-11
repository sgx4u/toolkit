import type { IterateeType } from "../types/iteratee.type.js";
import { typeError } from "./errors.util.js";
import { assertIteratee, resolveIteratee } from "./iteratee.util.js";

/** One finite number and the item it came from. */
export type NumericSampleType<Item> = {
    item: Item;
    value: number;
};

/**
 * Reads a finite number from each item.
 *
 * When `by` is omitted, the item itself must be a finite number. When `by`
 * is set, its result must be a finite number.
 *
 * @param functionName - Used when the message should name the function. The argument name stays `by` or `items`.
 * @param itemRequirement - What an item must be when `by` is omitted, for a
 * function that has no `by` to mention.
 * @throws {@link TypeError} When a value is not a finite number, or `by` is not an iteratee.
 */
export function readFiniteNumbers<Item>({
    functionName,
    array,
    by,
    itemRequirement = "finite numbers when `by` is omitted",
}: {
    functionName: string;
    array: readonly Item[];
    by: IterateeType<Item, number> | undefined;
    itemRequirement?: string;
}): NumericSampleType<Item>[] {
    const samples: NumericSampleType<Item>[] = [];
    if (by === undefined) {
        for (let index = 0; index < array.length; index += 1) {
            const item = array[index] as Item;
            if (typeof item !== "number" || !Number.isFinite(item)) {
                throw typeError({
                    functionName: functionName,
                    name: "items",
                    requirement: itemRequirement,
                    received: item,
                });
            }

            samples.push({ item, value: item });
        }

        return samples;
    }

    assertIteratee({ functionName: functionName, name: "by", value: by });
    const read = resolveIteratee(by);
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const value = read(item, index, array);
        if (typeof value !== "number" || !Number.isFinite(value)) {
            throw typeError({
                functionName: functionName,
                name: "by",
                requirement: "a function or key that returns a finite number",
                received: value,
            });
        }

        samples.push({ item, value });
    }

    return samples;
}

/**
 * The arithmetic mean of finite numbers.
 *
 * A running sum of large values can overflow while their mean is finite,
 * such as `[1e308, 1e308, -1e308]`. Only then is each value divided by the
 * count first, so the common case keeps one division and its rounding.
 * `@sgx4u/number` has a correctly rounded `mean` that is about ten times
 * slower.
 *
 * @param values - Finite numbers. Not empty.
 */
export function meanOf(values: readonly number[]): number {
    let total = 0;
    for (const value of values) {
        total += value;
    }
    if (Number.isFinite(total)) return total / values.length;

    let scaledTotal = 0;
    for (const value of values) {
        scaledTotal += value / values.length;
    }

    return scaledTotal;
}
