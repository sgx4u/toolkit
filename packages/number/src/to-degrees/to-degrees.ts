import { toFinite } from "../utils/number.util.js";

/**
 * Converts an angle from radians to degrees.
 *
 * A number that is not finite gives `undefined`.
 *
 * @example
 * toDegrees(Math.PI) // 180
 * @see {@link toRadians} Converts back.
 */
export function toDegrees(radians: number): number | undefined {
    return toFinite((radians * 180) / Math.PI);
}
