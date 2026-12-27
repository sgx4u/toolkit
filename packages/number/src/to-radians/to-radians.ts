import { toFinite } from "../utils/number.util.js";

/**
 * Converts an angle from degrees to radians.
 *
 * A number that is not finite gives `undefined`.
 *
 * @example
 * toRadians(180) // 3.141592653589793
 * @see {@link toDegrees} Converts back.
 */
export function toRadians(degrees: number): number | undefined {
    return toFinite((degrees * Math.PI) / 180);
}
