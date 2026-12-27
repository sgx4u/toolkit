import type { SubtractPreciseArgumentsType } from "./subtract-precise.type.js";
import { addDecimals } from "../utils/decimal.util.js";

/**
 * Subtracts one number from another as the decimals they are written as.
 *
 * `0.3 - 0.1` is `0.2`. A number that is not finite, or a result too large for
 * a number, gives `undefined`.
 *
 * @example
 * subtractPrecise({ first: 0.3, second: 0.1 }) // 0.2
 * @see {@link addPrecise} Adds in decimal.
 */
export function subtractPrecise({
    first,
    second,
}: SubtractPreciseArgumentsType): number | undefined {
    return addDecimals(first, -second);
}
