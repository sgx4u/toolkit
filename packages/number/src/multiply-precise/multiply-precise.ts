import type { MultiplyPreciseArgumentsType } from "./multiply-precise.type.js";
import { multiplyDecimals } from "../utils/decimal.util.js";

/**
 * Multiplies two numbers as the decimals they are written as.
 *
 * `19.99 * 100` is `1999`. A number that is not finite, or a result too large
 * for a number, gives `undefined`.
 *
 * @example
 * multiplyPrecise({ first: 19.99, second: 100 }) // 1999
 * multiplyPrecise({ first: 0.1, second: 3 }) // 0.3
 * @see {@link dividePrecise} Divides in decimal.
 */
export function multiplyPrecise({
    first,
    second,
}: MultiplyPreciseArgumentsType): number | undefined {
    return multiplyDecimals(first, second);
}
