import { decodeBase64ToBytes } from "@sgx4u/string";

/**
 * Reads a vector from Base64 of 32-bit floats, the form embedding APIs send.
 *
 * Text that is not Base64, or whose bytes are not a whole number of floats,
 * gives `undefined`. An empty text is an empty vector. Nothing throws.
 *
 * @example
 * decodeVector("AACAPwAAAMA=") // Float32Array [1, -2]
 * decodeVector("AAA=") // undefined
 * @see {@link encodeVector} Writes a vector.
 */
export function decodeVector(
    text: string,
): Float32Array<ArrayBuffer> | undefined {
    const bytes = decodeBase64ToBytes(text);
    if (bytes === undefined || bytes.length % 4 !== 0) return undefined;

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const vector = new Float32Array(bytes.length / 4);
    for (let index = 0; index < vector.length; index += 1) {
        vector[index] = view.getFloat32(index * 4, true);
    }

    return vector;
}
