import type { VectorType } from "../types/vector.type.js";
import { assertFiniteResult } from "../utils/vector.util.js";

/**
 * Stores a vector as one bit for each number, 32 times smaller than 32-bit
 * floats.
 *
 * A bit is `1` for a number above 0 and `0` for the rest. Eight bits make a
 * byte, the first number in its highest bit, and the last byte is filled with
 * zeros. It suits a first, rough search whose best results are scored again
 * with the full vectors. The input is not mutated.
 *
 * @throws {@link RangeError} When the vector holds `NaN` or `Infinity`.
 * @example
 * toBinaryVector([1, -1, 1, 1, -1, -1, -1, 1, 1]) // Uint8Array [177, 128]
 * @see {@link getHammingSimilarity} Compares two of these.
 * @see {@link quantizeVector} Keeps more of each number.
 */
export function toBinaryVector(vector: VectorType): Uint8Array<ArrayBuffer> {
    const bytes = new Uint8Array(Math.ceil(vector.length / 8));
    for (let index = 0; index < vector.length; index += 1) {
        const value = vector[index]!;
        assertFiniteResult("toBinaryVector", value);
        if (value > 0) bytes[index >> 3]! |= 128 >> (index & 7);
    }

    return bytes;
}
