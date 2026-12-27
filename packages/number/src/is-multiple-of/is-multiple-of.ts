import type { IsMultipleOfArgumentsType } from "./is-multiple-of.type.js";
import { alignDecimals } from "../utils/decimal.util.js";

/**
 * Tells whether a number is a whole multiple of another.
 *
 * The numbers are compared as decimals, so `0.3` is a multiple of `0.1`. A
 * divisor of 0, or a number that is not finite, gives `false`.
 *
 * @example
 * isMultipleOf({ value: 15, divisor: 5 }) // true
 * isMultipleOf({ value: 0.3, divisor: 0.1 }) // true
 * @see {@link roundToIncrement} Rounds to the nearest multiple.
 */
export function isMultipleOf({
    value,
    divisor,
}: IsMultipleOfArgumentsType): boolean {
    const aligned = alignDecimals([value, divisor]);
    if (aligned === undefined) return false;

    const [dividend, step] = aligned.digits;

    return step !== 0n && dividend % step === 0n;
}
