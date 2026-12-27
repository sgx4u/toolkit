import type { DecreaseByPercentageArgumentsType } from "./decrease-by-percentage.type.js";
import { addDecimals, multiplyDecimals } from "../utils/decimal.util.js";

/**
 * Takes a percentage of a number off it, in decimal.
 *
 * A number that is not finite gives `undefined`.
 *
 * @example
 * decreaseByPercentage({ value: 80, percent: 25 }) // 60
 * @see {@link increaseByPercentage} Adds a percentage.
 */
export function decreaseByPercentage({
    value,
    percent,
}: DecreaseByPercentageArgumentsType): number | undefined {
    const part = multiplyDecimals(value, percent, 2);

    return part === undefined ? undefined : addDecimals(value, -part);
}
