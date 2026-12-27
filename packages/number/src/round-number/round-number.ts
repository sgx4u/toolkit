import type { RoundNumberArgumentsType } from "./round-number.type.js";
import { readDecimal, toNumber } from "../utils/decimal.util.js";
import { divideRounded } from "../utils/rounding.util.js";

/** Largest number of places, past what any number holds. */
const maximumPrecision = 400;

/**
 * Rounds a number to decimal places, as its decimal text reads.
 *
 * `1.005` to 2 places is `1.01`, where `Math.round` and `toFixed` give `1`. A
 * number that is not finite, or a precision that is not a whole number from
 * -400 to 400, gives `undefined`.
 *
 * @example
 * roundNumber(2.5) // 3
 * roundNumber({ value: 1.005, precision: 2 }) // 1.01
 * roundNumber({ value: 2.5, mode: "halfEven" }) // 2
 * roundNumber({ value: -1.29, precision: 1, mode: "trunc" }) // -1.2
 * roundNumber({ value: 1234, precision: -2 }) // 1200
 * @see {@link roundToIncrement} Rounds to a step such as `0.05`.
 */
export function roundNumber(
    input: number | RoundNumberArgumentsType,
): number | undefined {
    const {
        value,
        precision = 0,
        mode = "halfExpand",
    } = typeof input === "number" ? { value: input } : input;
    if (
        !Number.isInteger(precision) ||
        Math.abs(precision) > maximumPrecision
    ) {
        return undefined;
    }

    const decimal = readDecimal(value);
    if (decimal === undefined) return undefined;
    if (decimal.scale <= precision) return value;

    const step = 10n ** BigInt(decimal.scale - precision);

    return toNumber({
        digits: divideRounded(decimal.digits, step, mode),
        scale: precision,
    });
}
