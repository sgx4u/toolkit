import type { SortNaturalArgumentsType } from "./sort-natural.type.js";
import { sortBy } from "../sort-by/sort-by.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { readItem } from "../utils/sort.util.js";

/**
 * Sorts a copy of `array` so that number-like parts of text compare as numbers:
 * `"item2"` comes before `"item10"`.
 *
 * It is `sortBy` with one key and `numeric: true`, so the sort is stable,
 * numbers and dates compare by value, `nulls` and the other options behave the
 * same, and the empty array gives `[]`. Keys that the numeric collator treats
 * as equal, such as `"a01"` and `"a1"`, keep their input order. The result is a
 * new array and the input is not mutated.
 *
 * Pre-release versions come out in the wrong order, `1.0.0` before
 * `1.0.0-beta`; they need `compareVersions` of `@sgx4u/code`.
 *
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 language tag.
 * @example
 * sortNatural(["item10", "item2", "item1"]) // ["item1", "item2", "item10"]
 * sortNatural({ array: [{ id: "a10" }, { id: "a2" }], by: "id" }) // [{ id: "a2" }, { id: "a10" }]
 * @see {@link getRanks} Ranks items with the same compare options and `numeric: true` when wanted.
 * @see {@link sortBy} Sorts by several keys and gives each key its own options.
 */
export function sortNatural<Item>(array: readonly Item[]): Item[];
export function sortNatural<Item>(
    sortNaturalArguments: SortNaturalArgumentsType<Item>,
): Item[];
export function sortNatural<Item>(
    input: readonly Item[] | SortNaturalArgumentsType<Item>,
): Item[] {
    const {
        array,
        by = readItem,
        ...options
    } = readArrayArguments<SortNaturalArgumentsType<Item>>(input);

    return sortBy({ ...options, array, keys: [by], numeric: true });
}
