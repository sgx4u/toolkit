import type { InterpolateAlongValuesArgumentsType } from "./interpolate-along-values.type.js";
import { blend } from "../utils/interpolation.util.js";
import { toFinite } from "../utils/number.util.js";

/**
 * Blends along a list of values, such as the stops of an animation.
 *
 * The values are evenly spaced from amount 0 to 1. An amount outside that goes
 * on along the first or last pair. One value is the answer for every amount. An
 * empty list, or an amount or a result that is not finite, gives `undefined`.
 *
 * @example
 * interpolateAlongValues({ values: [0, 10, 100], amount: 0.75 }) // 55
 * @see {@link interpolateLinear} Blends between two values.
 */
export function interpolateAlongValues({
    values,
    amount,
}: InterpolateAlongValuesArgumentsType): number | undefined {
    if (values.length === 0) return undefined;

    const segments = Math.max(1, values.length - 1);
    const scaled = amount * segments;
    const index = Math.min(segments - 1, Math.max(0, Math.floor(scaled)));
    const start = values[index] as number;
    const end = values[index + 1] ?? start;

    return toFinite(blend(start, end, scaled - index));
}
