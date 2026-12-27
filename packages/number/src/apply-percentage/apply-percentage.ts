import type { ApplyPercentageArgumentsType } from "./apply-percentage.type.js";
import { multiplyDecimals } from "../utils/decimal.util.js";

/**
 * Returns a percentage of a number, in decimal.
 *
 * A number that is not finite gives `undefined`.
 *
 * @example
 * applyPercentage({ value: 200, percent: 15 }) // 30
 * applyPercentage({ value: 19.99, percent: 10 }) // 1.999
 * @see {@link getPercentage} Finds the percentage from two numbers.
 */
export function applyPercentage({
    value,
    percent,
}: ApplyPercentageArgumentsType): number | undefined {
    return multiplyDecimals(value, percent, 2);
}
