const table = /* @__PURE__ */ createTable();

/**
 * Returns the CRC-32 checksum of bytes, as ZIP, gzip and PNG files store it.
 *
 * It finds damage from a bad copy or download. It does not protect against a
 * change made on purpose, which a hash or a signature does. No bytes give `0`.
 *
 * @returns An unsigned 32-bit integer.
 * @example
 * getCrc32(new TextEncoder().encode("123456789")) // 0xcbf43926
 * @see {@link createZip} Stores this checksum for each file.
 */
export function getCrc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    // An index loop, because iterating a typed array is several times slower.
    for (let index = 0; index < bytes.length; index += 1) {
        crc = table[(crc ^ bytes[index]!) & 0xff]! ^ (crc >>> 8);
    }

    return (crc ^ 0xffffffff) >>> 0;
}

/** The checksum of each possible byte, for the reversed CRC-32 polynomial. */
function createTable(): Uint32Array {
    return Uint32Array.from({ length: 256 }, (_, byte) => {
        let crc = byte;
        for (let bit = 0; bit < 8; bit += 1) {
            crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
        }

        return crc;
    });
}
