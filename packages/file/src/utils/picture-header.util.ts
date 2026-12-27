import { hasText, readLittleEndian } from "./bytes.util.js";

/** `BM`, two empty reserved fields and a known size of the header. */
export function isBitmap(bytes: Uint8Array): boolean {
    return (
        hasText(bytes, 0, "BM") &&
        readLittleEndian(bytes, 6, 4) === 0 &&
        [12, 40, 52, 56, 64, 108, 124].includes(readLittleEndian(bytes, 14, 4))
    );
}

/** An icon header whose first picture lies after the list of pictures. */
export function isIcon(bytes: Uint8Array): boolean {
    const count = readLittleEndian(bytes, 4, 2);

    return (
        hasText(bytes, 0, "\0\0\x01\0") &&
        count > 0 &&
        bytes[9] === 0 &&
        readLittleEndian(bytes, 10, 2) <= 1 &&
        readLittleEndian(bytes, 14, 4) > 0 &&
        readLittleEndian(bytes, 18, 4) >= 6 + 16 * count
    );
}
