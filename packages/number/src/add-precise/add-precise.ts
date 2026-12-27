import type { AddPreciseArgumentsType } from "./add-precise.type.js";
import { addDecimals } from "../utils/decimal.util.js";

/**
 * Adds two numbers as the decimals they are written as.
 *
 * `0.1 + 0.2` is `0.3`, with no binary rounding left over. A number that is not
 * finite, or a result too large for a number, gives `undefined`.
 *
 * @example
 * addPrecise({ first: 0.1, second: 0.2 }) // 0.3
 * @see {@link subtractPrecise} Subtracts in decimal.
 */
export function addPrecise({
    first,
    second,
}: AddPreciseArgumentsType): number | undefined {
    return addDecimals(first, second);
}
