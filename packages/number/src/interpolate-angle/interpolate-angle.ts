import type { InterpolateAngleArgumentsType } from "./interpolate-angle.type.js";
import { toFinite } from "../utils/number.util.js";

/**
 * Turns from one angle towards another the short way round.
 *
 * The result is `start` plus part of the turn, so it can lie outside one full
 * circle. A number that is not finite gives `undefined`.
 *
 * @example
 * interpolateAngle({ start: 350, end: 10, amount: 0.5, unit: "degrees" }) // 360
 * @see {@link wrapNumber} Brings the result back into one circle.
 */
export function interpolateAngle({
    start,
    end,
    amount,
    unit = "radians",
}: InterpolateAngleArgumentsType): number | undefined {
    const turn = unit === "degrees" ? 360 : Math.PI * 2;
    let difference = (end - start) % turn;
    if (difference > turn / 2) difference -= turn;
    if (difference < -turn / 2) difference += turn;

    return toFinite(start + difference * amount);
}
