import type { IsInRangeArgumentsType } from "./is-in-range.type.js";

/**
 * Tells whether a number lies between two bounds.
 *
 * Both bounds are in the range unless `includeUpper` is `false`. `NaN`, and a
 * `lower` above `upper`, give `false`.
 *
 * @example
 * isInRange({ value: 10, lower: 1, upper: 10 }) // true
 * isInRange({ value: 10, lower: 1, upper: 10, includeUpper: false }) // false
 * @see {@link clamp} Moves a number into a range.
 */
export function isInRange({
    value,
    lower,
    upper,
    includeUpper = true,
}: IsInRangeArgumentsType): boolean {
    return value >= lower && (includeUpper ? value <= upper : value < upper);
}
