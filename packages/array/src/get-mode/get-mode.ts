import type { GetModeArgumentsType } from "./get-mode.type.js";
import { getFrequencies } from "../get-frequencies/get-frequencies.js";
import { readArrayArguments } from "../utils/arguments.util.js";

/**
 * Returns the most frequent items, in first-seen order.
 *
 * Items tied for the highest count are all returned, in first-seen order, so
 * when every item appears once, every item is a mode. Items are compared with
 * SameValueZero. When `by` is set, the frequency is of its result and each mode
 * is the first item of that result. An empty array gives `[]`. The input is not
 * mutated.
 *
 * @example
 * getMode(["a", "b", "a"]) // ["a"]
 * getMode(["a", "b"]) // ["a", "b"]
 * @see {@link getFrequencies} Returns the count of every value, not only the highest.
 */
export function getMode<Item>(array: readonly Item[]): Item[];
export function getMode<Item>(
    getModeArguments: GetModeArgumentsType<Item>,
): Item[];
export function getMode<Item>(
    input: readonly Item[] | GetModeArgumentsType<Item>,
): Item[] {
    const frequencies = getFrequencies(
        readArrayArguments<GetModeArgumentsType<Item>>(input),
    );
    const highest = frequencies.reduce(
        (most, { count }) => Math.max(most, count),
        0,
    );

    return frequencies
        .filter(({ count }) => count === highest)
        .map(({ item }) => item);
}
