import { readRatio } from "./decimal.util.js";
import { getCurrencyExponent } from "../get-currency-exponent/get-currency-exponent.js";

/**
 * A decimal of major units as whole minor units of `currency`, or a
 * `RangeError` when it is not one.
 */
export function toMinorUnits(
    value: string | number,
    currency: string,
    functionName: string,
    argument: string,
): bigint {
    const exponent = getCurrencyExponent(currency);
    const ratio = readRatio(value);
    const scaled = (ratio?.numerator ?? 0n) * 10n ** BigInt(exponent);
    if (ratio === undefined || scaled % ratio.denominator !== 0n) {
        throw new RangeError(
            `${functionName}: ${argument} must be a decimal with at most ${exponent} decimal places, received ${value}`,
        );
    }

    return scaled / ratio.denominator;
}
