import type { DividePreciseArgumentsType } from "./divide-precise.type.js";
import { divideDecimals } from "../utils/decimal.util.js";

/**
 * Divides one number by another as the decimals they are written as.
 *
 * `0.3 / 0.1` is `3`. Division by zero, a number that is not finite, or a
 * result too large for a number gives `undefined`.
 *
 * @example
 * dividePrecise({ first: 0.3, second: 0.1 }) // 3
 * dividePrecise({ first: 1, second: 0 }) // undefined
 * @see {@link multiplyPrecise} Multiplies in decimal.
 */
export function dividePrecise({
    first,
    second,
}: DividePreciseArgumentsType): number | undefined {
    return divideDecimals([first], [second]);
}
