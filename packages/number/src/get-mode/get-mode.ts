import type { GetModeArgumentsType } from "./get-mode.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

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
 */
export function getMode<Item>(array: readonly Item[]): Item[];
export function getMode<Item>(
    getModeArguments: GetModeArgumentsType<Item>,
): Item[];
export function getMode<Item>(
    input: readonly Item[] | GetModeArgumentsType<Item>,
): Item[] {
    const { array, by } = readArrayArguments<GetModeArgumentsType<Item>>(input);
    const readValue = by === undefined ? undefined : resolveIteratee(by);
    const entries = new Map<unknown, { item: Item; count: number }>();
    for (const [index, item] of array.entries()) {
        const value =
            readValue === undefined ? item : readValue(item, index, array);
        const entry = entries.get(value);
        if (entry === undefined) entries.set(value, { item, count: 1 });
        else entry.count += 1;
    }

    const counted = [...entries.values()];
    const highest = counted.reduce(
        (most, { count }) => Math.max(most, count),
        0,
    );

    return counted
        .filter(({ count }) => count === highest)
        .map(({ item }) => item);
}
