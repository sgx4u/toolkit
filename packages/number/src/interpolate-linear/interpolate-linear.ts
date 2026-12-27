import type { InterpolateLinearArgumentsType } from "./interpolate-linear.type.js";
import { blend } from "../utils/interpolation.util.js";
import { toFinite } from "../utils/number.util.js";

/**
 * Returns the value a given part of the way from `start` to `end`.
 *
 * This is linear interpolation, or lerp. An amount outside 0 to 1 goes past the
 * ends. An amount of 1 gives `end`, whatever `start` is. A result that is not
 * finite gives `undefined`.
 *
 * @example
 * interpolateLinear({ start: 10, end: 20, amount: 0.25 }) // 12.5
 * @see {@link interpolateInverse} Finds the amount for a value.
 */
export function interpolateLinear({
    start,
    end,
    amount,
}: InterpolateLinearArgumentsType): number | undefined {
    return toFinite(blend(start, end, amount));
}
