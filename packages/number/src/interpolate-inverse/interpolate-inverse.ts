import type { InterpolateInverseArgumentsType } from "./interpolate-inverse.type.js";
import { toFinite } from "../utils/number.util.js";

/**
 * Returns where a value sits between `start` and `end`, as an amount.
 *
 * `start` gives 0 and `end` gives 1, so this also normalizes a value. A value
 * outside them gives an amount below 0 or above 1. Equal `start` and `end`, or
 * a result that is not finite, give `undefined`.
 *
 * @example
 * interpolateInverse({ start: 10, end: 20, value: 12.5 }) // 0.25
 * @see {@link interpolateLinear} Turns an amount back into a value.
 */
export function interpolateInverse({
    start,
    end,
    value,
}: InterpolateInverseArgumentsType): number | undefined {
    return toFinite((value - start) / (end - start));
}
