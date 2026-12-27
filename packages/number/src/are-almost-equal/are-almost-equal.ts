import type { AreAlmostEqualArgumentsType } from "./are-almost-equal.type.js";

/**
 * Tells whether two numbers are equal within a small tolerance.
 *
 * Use it for results of floating-point arithmetic. The tolerance is absolute
 * for numbers up to 1 and relative above. `NaN` and infinite numbers are equal
 * to nothing.
 *
 * @example
 * areAlmostEqual({ first: 0.1 + 0.2, second: 0.3 }) // true
 * areAlmostEqual({ first: 100, second: 101, tolerance: 0.01 }) // true
 * @see {@link addPrecise} Adds without the rounding error in the first place.
 */
export function areAlmostEqual({
    first,
    second,
    tolerance = 1e-9,
}: AreAlmostEqualArgumentsType): boolean {
    const scale = Math.max(1, Math.abs(first), Math.abs(second));

    return (
        Number.isFinite(scale) && Math.abs(first - second) <= tolerance * scale
    );
}
