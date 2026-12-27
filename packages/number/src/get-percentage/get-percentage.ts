import type { GetPercentageArgumentsType } from "./get-percentage.type.js";
import { divideDecimals } from "../utils/decimal.util.js";

/**
 * Returns what percentage one number is of another.
 *
 * A `whole` of 0, or a number that is not finite, gives `undefined`.
 *
 * @example
 * getPercentage({ part: 30, whole: 200 }) // 15
 * getPercentage({ part: 1, whole: 0 }) // undefined
 * @see {@link applyPercentage} Takes a percentage of a number.
 */
export function getPercentage({
    part,
    whole,
}: GetPercentageArgumentsType): number | undefined {
    return divideDecimals([part, 100], [whole]);
}
