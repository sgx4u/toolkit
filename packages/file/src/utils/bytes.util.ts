/**
 * Reads an unsigned big-endian number of `length` bytes at `offset`, or `NaN`
 * when the bytes end before it does.
 */
export function readBigEndian(
    bytes: Uint8Array,
    offset: number,
    length: number,
): number {
    if (!(offset + length <= bytes.length)) return Number.NaN;

    let value = 0;
    for (let index = offset; index < offset + length; index++) {
        value = value * 256 + bytes[index]!;
    }

    return value;
}

/**
 * Reads an unsigned little-endian number of `length` bytes at `offset`, or
 * `NaN` when the bytes end before it does.
 */
export function readLittleEndian(
    bytes: Uint8Array,
    offset: number,
    length: number,
): number {
    if (!(offset + length <= bytes.length)) return Number.NaN;

    let value = 0;
    for (let index = offset + length - 1; index >= offset; index--) {
        value = value * 256 + bytes[index]!;
    }

    return value;
}

/**
 * Tells whether the bytes at `offset` are the characters of `text`, each one a
 * byte from 0 to 255.
 */
export function hasText(
    bytes: Uint8Array,
    offset: number,
    text: string,
): boolean {
    if (offset + text.length > bytes.length) return false;

    for (let index = 0; index < text.length; index++) {
        if (bytes[offset + index] !== text.charCodeAt(index)) return false;
    }

    return true;
}
