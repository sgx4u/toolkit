import type { IncreaseByPercentageArgumentsType } from "./increase-by-percentage.type.js";
import { addDecimals, multiplyDecimals } from "../utils/decimal.util.js";

/**
 * Adds a percentage of a number to it, in decimal.
 *
 * A number that is not finite gives `undefined`.
 *
 * @example
 * increaseByPercentage({ value: 100, percent: 18 }) // 118
 * @see {@link decreaseByPercentage} Takes a percentage off.
 */
export function increaseByPercentage({
    value,
    percent,
}: IncreaseByPercentageArgumentsType): number | undefined {
    const part = multiplyDecimals(value, percent, 2);

    return part === undefined ? undefined : addDecimals(value, part);
}
