import type { RemapRangeArgumentsType } from "./remap-range.type.js";
import { blend } from "../utils/interpolation.util.js";
import { toFinite } from "../utils/number.util.js";

/**
 * Moves a number from one range to the same place in another.
 *
 * A range may run downwards. A value outside the source range goes outside the
 * target range unless `clamp` is set. An empty source range, or a result that
 * is not finite, gives `undefined`.
 *
 * @example
 * remapRange({ value: 5, fromStart: 0, fromEnd: 10, toStart: 0, toEnd: 100 }) // 50
 * remapRange({ value: 15, fromStart: 0, fromEnd: 10, toStart: 0, toEnd: 100, clamp: true }) // 100
 * @see {@link interpolateInverse} Gives the place in the source range.
 */
export function remapRange({
    value,
    fromStart,
    fromEnd,
    toStart,
    toEnd,
    clamp = false,
}: RemapRangeArgumentsType): number | undefined {
    const amount = toFinite((value - fromStart) / (fromEnd - fromStart));
    if (amount === undefined) return undefined;

    const used = clamp ? Math.min(1, Math.max(0, amount)) : amount;

    return toFinite(blend(toStart, toEnd, used));
}
