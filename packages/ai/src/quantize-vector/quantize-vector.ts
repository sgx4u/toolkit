import type { VectorType } from "../types/vector.type.js";
import { assertFiniteResult } from "../utils/vector.util.js";
import type { QuantizedVectorType } from "./quantize-vector.type.js";

/**
 * Stores a vector as 8-bit integers with one scale, a quarter of the size of
 * 32-bit floats.
 *
 * The largest absolute number becomes 127 and the others follow, with no
 * offset, so `values` points the same way as the vector: cosine similarity
 * works on `values` as they are, with a small error. Each number is off by at
 * most half of `scale` after {@link dequantizeVector}. The input is not
 * mutated. `JSON.stringify` writes an `Int8Array` as an object, so to keep the
 * result as JSON, store `Array.from(values)` and read it back with
 * `Int8Array.from`.
 *
 * @throws {@link RangeError} When the vector holds `NaN` or `Infinity`.
 * @example
 * quantizeVector([0.5, -1, 0])
 * // { values: Int8Array [64, -127, 0], scale: 0.007874015748031496 }
 * @see {@link dequantizeVector} Restores the floats.
 * @see {@link toBinaryVector} Stores one bit for each number.
 */
export function quantizeVector(vector: VectorType): QuantizedVectorType {
    let largest = 0;
    for (let index = 0; index < vector.length; index += 1) {
        largest = Math.max(largest, Math.abs(vector[index]!));
    }

    assertFiniteResult("quantizeVector", largest);

    const values = new Int8Array(vector.length);
    if (largest > 0) {
        for (let index = 0; index < vector.length; index += 1) {
            values[index] = Math.round((vector[index]! / largest) * 127);
        }
    }

    return { values, scale: largest / 127 };
}
