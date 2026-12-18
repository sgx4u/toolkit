import type {
    GetWindowAggregatesArgumentsType,
    WindowAggregateNameType,
    WindowAggregateType,
} from "./get-window-aggregates.type.js";
import { listWindowBounds } from "../utils/window.util.js";

const namedAggregates: Record<
    WindowAggregateNameType,
    (numbers: number[]) => number
> = {
    sum: sumOf,
    mean: (numbers) => sumOf(numbers) / numbers.length,
    min: (numbers) => numbers.reduce((a, b) => (b < a ? b : a)),
    max: (numbers) => numbers.reduce((a, b) => (b > a ? b : a)),
};

/**
 * Computes a value for each sliding window of an array.
 *
 * A window is `size` items that start at `0`, `step`, `2 * step`, and so on.
 * `aggregate` is `"sum"`, `"mean"`, `"min"` or `"max"` of the numbers in the
 * window, or a function of the window's items. A window that starts within
 * `size` of the end would hold only the items that remain, so it is left out
 * unless `partial` is `true`. An empty array, or an array shorter than `size`
 * without `partial: true`, gives `[]`. Each window's `items` is a new array,
 * and a function aggregate receives that same array. A `step` below `size`
 * makes windows overlap. The input is not mutated.
 *
 * @returns One `{ start, end, items, value }` per window; `end` is exclusive,
 * so it is `start + items.length`.
 * @throws {@link RangeError} When `size` or `step` is not a positive integer.
 * @decision Only full windows are returned by default, because a moving window over data expects every window to hold `size` items; `partial: true` keeps the short ones at the end.
 * @decision There is no size limit, because an ordinary moving window (200 over 10,000 points) copies more than 1,000,000 items.
 * @decision `"min"` and `"max"` compare with `<` and `>`, so a window that holds `NaN` has no specified value.
 * @example
 * getWindowAggregates({ array: [1, 2, 3, 4], size: 2, step: 2, aggregate: "sum" })
 * // [{ start: 0, end: 2, items: [1, 2], value: 3 }, { start: 2, end: 4, items: [3, 4], value: 7 }]
 * getWindowAggregates({ array: [1, 2, 3], size: 2, aggregate: (items) => items.length })
 * // [{ start: 0, end: 2, items: [1, 2], value: 2 }, { start: 1, end: 3, items: [2, 3], value: 2 }]
 * @see {@link createWindows} Copies the windows without computing a value.
 */
export function getWindowAggregates(
    getWindowAggregatesArguments: GetWindowAggregatesArgumentsType<
        number,
        WindowAggregateNameType
    >,
): WindowAggregateType<number, number>[];
export function getWindowAggregates<Item, Result>(
    getWindowAggregatesArguments: GetWindowAggregatesArgumentsType<
        Item,
        (items: Item[]) => Result
    >,
): WindowAggregateType<Item, Result>[];
export function getWindowAggregates<Item, Result>({
    array,
    size,
    step = 1,
    aggregate,
    partial = false,
}: GetWindowAggregatesArgumentsType<
    Item,
    WindowAggregateNameType | ((items: Item[]) => Result)
>): WindowAggregateType<Item, Result | number>[] {
    const aggregateItems =
        typeof aggregate === "function"
            ? aggregate
            : (namedAggregates[aggregate] as (items: Item[]) => number);

    return listWindowBounds({
        functionName: "getWindowAggregates",
        length: array.length,
        size,
        step,
        partial,
    }).map(({ start, end }) => {
        const items = array.slice(start, end);

        return { start, end, items, value: aggregateItems(items) };
    });
}

/** Adds up the numbers of one window. */
function sumOf(numbers: number[]): number {
    let total = 0;
    for (const value of numbers) total += value;

    return total;
}
