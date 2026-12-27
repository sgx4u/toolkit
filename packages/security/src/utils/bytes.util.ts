import type { CryptoDataType } from "../types/crypto.type.js";

/**
 * Gives the bytes of text, as UTF-8, or a copy of the bytes, so that Web Crypto
 * gets an `ArrayBuffer` of exactly this data.
 *
 * Another value would turn into bytes that mean nothing: `undefined`, such as an
 * environment variable that is not set, into none at all. So it is refused.
 *
 * @throws {RangeError} When the data is not text or bytes.
 */
export function toBytes(
    data: CryptoDataType,
    functionName: string,
    name: string,
): Uint8Array<ArrayBuffer> {
    if (typeof data === "string") return new TextEncoder().encode(data);
    if (isBytes(data)) {
        // Another typed array is read by its bytes, not by its items.
        const bytes = ArrayBuffer.isView(data)
            ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
            : new Uint8Array(data);

        return new Uint8Array(bytes);
    }

    throw new RangeError(
        `${functionName}: ${name} must be text or bytes, received ${data === null ? "null" : typeof data}`,
    );
}

/** Joins byte arrays into a new one. */
export function joinBytes(
    ...parts: readonly Uint8Array[]
): Uint8Array<ArrayBuffer> {
    const joined = new Uint8Array(
        parts.reduce((length, part) => length + part.length, 0),
    );
    let offset = 0;
    for (const part of parts) {
        joined.set(part, offset);
        offset += part.length;
    }

    return joined;
}

/** Tells whether a value holds bytes, also one of another realm. */
export function isBytes(
    value: unknown,
): value is Uint8Array<ArrayBuffer> | ArrayBuffer {
    return (
        ArrayBuffer.isView(value) ||
        Object.prototype.toString.call(value) === "[object ArrayBuffer]"
    );
}
