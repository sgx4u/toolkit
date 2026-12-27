import { encodeBase64 } from "@sgx4u/string";
import type { VectorType } from "../types/vector.type.js";

/**
 * Writes a vector as Base64 of 32-bit floats, a third of the size of its JSON.
 *
 * Each number takes 4 bytes, least significant first, the form embedding APIs
 * send. A number is rounded to the nearest 32-bit float, and one too large for
 * it becomes `Infinity`. The input is not mutated.
 *
 * @example
 * encodeVector([1, -2]) // "AACAPwAAAMA="
 * @see {@link decodeVector} Reads it back.
 */
export function encodeVector(vector: VectorType): string {
    const view = new DataView(new ArrayBuffer(vector.length * 4));
    for (let index = 0; index < vector.length; index += 1) {
        view.setFloat32(index * 4, vector[index]!, true);
    }

    return encodeBase64(view.buffer);
}
