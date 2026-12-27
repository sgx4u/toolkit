import type { WrapNumberArgumentsType } from "./wrap-number.type.js";
import { alignDecimals, toNumber } from "../utils/decimal.util.js";

/**
 * Wraps a number around a range, as an angle wraps around 360.
 *
 * The result is at least `lower` and below `upper`, so it is also the modulo
 * that is never negative. A number already in the range is returned as it is,
 * even when a bound is infinite. Another is wrapped in decimal, on the numbers
 * as they are written, so no binary rounding is left over; a result that
 * rounds to `upper` is given as `lower`. A `lower` that is not below `upper`,
 * or a number outside the range that is not finite or whose range has no finite
 * width, gives `undefined`.
 *
 * @example
 * wrapNumber({ value: 370, lower: 0, upper: 360 }) // 10
 * wrapNumber({ value: -1, lower: 0, upper: 5 }) // 4
 * wrapNumber({ value: 370.1, lower: 0, upper: 360 }) // 10.1
 * @see {@link clamp} Stops at the bounds instead.
 */
export function wrapNumber({
    value,
    lower,
    upper,
}: WrapNumberArgumentsType): number | undefined {
    if (!(lower < upper)) return undefined;
    if (value >= lower && value < upper) return value;

    if (!Number.isFinite(upper - lower)) return undefined;

    const aligned = alignDecimals([value, lower, upper]);
    if (aligned === undefined) return undefined;

    const [at, start, end] = aligned.digits;
    const width = end - start;
    const offset = (((at - start) % width) + width) % width;
    const wrapped = toNumber({ digits: start + offset, scale: aligned.scale });

    // A number just under `lower` can round to `upper` itself.
    return wrapped === upper ? lower : wrapped;
}
