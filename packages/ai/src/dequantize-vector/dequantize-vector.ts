import type { DequantizeVectorArgumentsType } from "./dequantize-vector.type.js";

/**
 * Restores the numbers of a vector stored as 8-bit integers.
 *
 * Each number is the stored integer times `scale`, within half of `scale` of
 * the original. The result is a new number array.
 *
 * @throws {@link RangeError} When `scale` is not a finite number of at least 0.
 * @example
 * dequantizeVector({ values: [64, -127, 0], scale: 0.5 }) // [32, -63.5, 0]
 * @see {@link quantizeVector} Stores a vector as 8-bit integers.
 */
export function dequantizeVector({
    values,
    scale,
}: DequantizeVectorArgumentsType): number[] {
    if (!(scale >= 0 && scale < Number.POSITIVE_INFINITY)) {
        throw new RangeError(
            `dequantizeVector: scale must be a finite number of at least 0, received ${scale}`,
        );
    }

    return Array.from(values, (value) => value * scale);
}
