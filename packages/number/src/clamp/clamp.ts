import type { ClampArgumentsType } from "./clamp.type.js";

/**
 * Keeps a number between two bounds.
 *
 * A value outside the range becomes the nearer bound. `NaN` as the value or a
 * bound, and a `lower` above `upper`, give `undefined`.
 *
 * @example
 * clamp({ value: 12, lower: 0, upper: 10 }) // 10
 * clamp({ value: -3, lower: 0, upper: 10 }) // 0
 * @see {@link wrapNumber} Wraps around the range instead.
 */
export function clamp({
    value,
    lower,
    upper,
}: ClampArgumentsType): number | undefined {
    if (Number.isNaN(value) || !(lower <= upper)) return undefined;

    return Math.min(upper, Math.max(lower, value));
}
