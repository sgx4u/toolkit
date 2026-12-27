/**
 * Joins parts into one array of bytes.
 *
 * @example
 * joinBytes([Uint8Array.of(1), Uint8Array.of(2, 3)]) // Uint8Array [1, 2, 3]
 */
export function joinBytes(
    parts: readonly Uint8Array[],
): Uint8Array<ArrayBuffer> {
    const joined = new Uint8Array(
        parts.reduce((total, part) => total + part.length, 0),
    );
    let position = 0;
    for (const part of parts) {
        joined.set(part, position);
        position += part.length;
    }

    return joined;
}
