import type { GetRanksArgumentsType, RankTiesType } from "./get-ranks.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { prepareSortKey, readItem } from "../utils/sort.util.js";

/**
 * Returns the rank of each item, in input order, starting at 1.
 *
 * Rank 1 is the first item in the order `sortBy` would give with the same
 * `by`, `direction` and compare options. Tied items share a rank: `"minimum"`
 * gives every tied item the first rank of the tie, `"dense"` leaves no gap
 * after a tie, and `"average"` gives the mean of the ranks the tie occupies.
 * An empty array gives `[]`. A bare array is the same as `{ array }`. The
 * input is not mutated. `numeric` and `sensitivity` take precedence over
 * `-u-kn` and `-u-ks` extensions in `locale`.
 *
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 language tag, even for an empty array.
 * @example
 * getRanks([30, 10, 20]) // [3, 1, 2]
 * getRanks({ array: [10, 20, 20, 30], ties: "dense" }) // [1, 2, 2, 3]
 * getRanks({ array: [{ n: 2 }, { n: 1 }], by: "n" }) // [2, 1]
 * @see {@link sortBy} Sorts a copy of an array by the same keys and options.
 * @see {@link sortNatural} Sorts by one key with numeric text order.
 * @see {@link getTopItems} Returns the first items of the same order.
 */
export function getRanks<Item>(array: readonly Item[]): number[];
export function getRanks<Item>(
    getRanksArguments: GetRanksArgumentsType<Item>,
): number[];
export function getRanks<Item>(
    input: readonly Item[] | GetRanksArgumentsType<Item>,
): number[] {
    const {
        array,
        by = readItem,
        ties = "minimum",
        ...options
    } = readArrayArguments<GetRanksArgumentsType<Item>>(input);
    const { read, compare } = prepareSortKey(by, options);
    const values = array.map(read);
    const order = array
        .map((_item, index) => index)
        .sort((left, right) => compare(values[left], values[right]));

    return rankSortedIndexes(order, values, compare, ties);
}

/** Writes the rank of each input index from the indexes in sorted order. */
function rankSortedIndexes(
    order: readonly number[],
    values: readonly unknown[],
    compare: (left: unknown, right: unknown) => number,
    ties: RankTiesType,
): number[] {
    const ranks = Array.from({ length: order.length }, () => 0);
    let start = 0;
    let dense = 1;
    while (start < order.length) {
        let end = start + 1;
        while (
            end < order.length &&
            compare(
                values[order[start] as number],
                values[order[end] as number],
            ) === 0
        ) {
            end += 1;
        }

        const rank = readTieRank(ties, start, end, dense);
        for (let index = start; index < end; index += 1) {
            ranks[order[index] as number] = rank;
        }

        dense += 1;
        start = end;
    }

    return ranks;
}

/** The shared rank of the sorted span from `start` to `end`. */
function readTieRank(
    ties: RankTiesType,
    start: number,
    end: number,
    dense: number,
): number {
    if (ties === "dense") return dense;
    if (ties === "average") return (start + 1 + end) / 2;

    return start + 1;
}
