import type { RoundToIncrementArgumentsType } from "./round-to-increment.type.js";
import { alignDecimals, toNumber } from "../utils/decimal.util.js";
import { divideRounded } from "../utils/rounding.util.js";

/**
 * Rounds a number to a multiple of a step, in decimal.
 *
 * A number that is not finite, or an increment that is not above 0, gives
 * `undefined`.
 *
 * @example
 * roundToIncrement({ value: 1.13, increment: 0.25 }) // 1.25
 * roundToIncrement({ value: 17, increment: 5, mode: "floor" }) // 15
 * @see {@link roundNumber} Rounds to decimal places.
 */
export function roundToIncrement({
    value,
    increment,
    mode = "halfExpand",
}: RoundToIncrementArgumentsType): number | undefined {
    const aligned = alignDecimals([value, increment]);
    if (aligned === undefined || increment <= 0) return undefined;

    const [digits, step] = aligned.digits;

    return toNumber({
        digits: divideRounded(digits, step, mode) * step,
        scale: aligned.scale,
    });
}
