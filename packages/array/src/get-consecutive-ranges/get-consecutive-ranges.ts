import type {
    ConsecutiveRangeType,
    GetConsecutiveRangesArgumentsType,
} from "./get-consecutive-ranges.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";

/**
 * Groups numbers into runs of consecutive integers.
 *
 * The result describes the set: it is sorted ascending, and a repeated number
 * counts once, whatever the input order. `[1, 2, 3, 5, 7, 8]` gives
 * `[[1, 3], [5, 5], [7, 8]]`. A single number is a run whose start and end
 * are that number. An empty array gives `[]`. A bare array is the same as
 * `{ array }`. The input is not mutated, and the result is a new array.
 *
 * @throws {@link RangeError} When a number is not a safe integer.
 * @example
 * getConsecutiveRanges([1, 2, 3, 5, 7, 8]) // [[1, 3], [5, 5], [7, 8]]
 * getConsecutiveRanges({ array: [3, 1, 2, 2] }) // [[1, 3]]
 * getConsecutiveRanges([]) // []
 * @see {@link createRange} Builds a range of numbers from `start` by `step`.
 */
export function getConsecutiveRanges(
    array: readonly number[],
): ConsecutiveRangeType[];
export function getConsecutiveRanges(
    getConsecutiveRangesArguments: GetConsecutiveRangesArgumentsType,
): ConsecutiveRangeType[];
export function getConsecutiveRanges(
    input: readonly number[] | GetConsecutiveRangesArgumentsType,
): ConsecutiveRangeType[] {
    const { array } =
        readArrayArguments<GetConsecutiveRangesArgumentsType>(input);
    for (const value of array) {
        if (!Number.isSafeInteger(value)) {
            throw new RangeError(
                `getConsecutiveRanges: each number must be a safe integer, received ${value}`,
            );
        }
    }

    const ranges: ConsecutiveRangeType[] = [];
    const sorted = [...new Set(array)].sort((left, right) => left - right);
    for (const value of sorted) {
        const last = ranges.at(-1);
        if (last !== undefined && value === last[1] + 1) last[1] = value;
        else ranges.push([value, value]);
    }

    return ranges;
}
