import type { CreateWindowsArgumentsType } from "./create-windows.type.js";
import { listWindowBounds } from "../utils/window.util.js";

/**
 * Copies windows of `size` items that start at `0`, `step`, `2 * step`, and so
 * on.
 *
 * A window starts at every `step` position. One that starts within `size` of
 * the end would hold only the items that remain, so it is left out unless
 * `partial` is `true`. An array shorter than `size` gives `[]`, or with
 * `partial: true` one short window per `step` position. An empty array gives
 * `[]`. Each window is a new array, and the input is not mutated.
 *
 * The windows are copies, and a `step` below `size` makes them overlap, so the
 * call holds about the number of windows times `size` items in memory.
 *
 * @throws {@link RangeError} When `size` or `step` is not a positive integer.
 * @decision Only full windows are returned by default, because a moving window over data expects every window to hold `size` items; `partial: true` keeps the short ones at the end.
 * @decision There is no size limit, because an ordinary moving window (200 over 10,000 points) copies more than 1,000,000 items.
 * @example
 * createWindows({ array: [1, 2, 3, 4], size: 3 }) // [[1, 2, 3], [2, 3, 4]]
 * createWindows({ array: [1, 2, 3, 4], size: 3, step: 2, partial: true }) // [[1, 2, 3], [3, 4]]
 * @see {@link getWindowAggregates} Computes a value for each window.
 * @see {@link chunk} Splits into windows that do not overlap, with the size as the step.
 */
export function createWindows<Item>({
    array,
    size,
    step = 1,
    partial = false,
}: CreateWindowsArgumentsType<Item>): Item[][] {
    return listWindowBounds({
        functionName: "createWindows",
        length: array.length,
        size,
        step,
        partial,
    }).map(({ start, end }) => array.slice(start, end));
}
