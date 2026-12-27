/**
 * Turns rupees into whole paise, with half a paisa rounded away from zero.
 *
 * The error of binary fractions is taken off first, so that `1.005` rupees are
 * `101` paise. A number that is not finite stays as it is.
 */
export function toPaise(rupees: number): number {
    const value = Number((rupees * 100).toPrecision(15));
    const rounded = Math.round(Math.abs(value));

    return value < 0 && rounded > 0 ? -rounded : rounded;
}
