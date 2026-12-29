const standardAlphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const urlAlphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/**
 * Encodes bytes as Base64.
 *
 * @example
 * encodeBase64Bytes({ bytes: new Uint8Array([104, 105]), urlSafe: false }) // "aGk="
 */
export function encodeBase64Bytes({
    bytes,
    urlSafe,
}: {
    bytes: Uint8Array;
    urlSafe: boolean;
}): string {
    const alphabet = encodeUtf8(urlSafe ? urlAlphabet : standardAlphabet);
    const { length } = bytes;
    const digits = new Uint8Array(Math.ceil((length * 4) / 3));
    let position = 0;
    for (let index = 0; index < length; index += 3) {
        const packed =
            (bytes[index]! << 16) |
            ((bytes[index + 1] ?? 0) << 8) |
            (bytes[index + 2] ?? 0);
        // The array ignores what is written past its end.
        digits[position] = alphabet[(packed >> 18) & 63]!;
        digits[position + 1] = alphabet[(packed >> 12) & 63]!;
        digits[position + 2] = alphabet[(packed >> 6) & 63]!;
        digits[position + 3] = alphabet[packed & 63]!;
        position += 4;
    }

    const encoded = joinAscii(digits);

    return urlSafe ? encoded : encoded.padEnd(Math.ceil(length / 3) * 4, "=");
}

/**
 * Turns ASCII codes into text. Text that is added up one character at a time
 * takes many times the memory for as long as it is kept.
 *
 * @example
 * joinAscii(new Uint8Array([104, 105])) // "hi"
 */
export function joinAscii(codes: Uint8Array): string {
    return new TextDecoder().decode(codes);
}

/**
 * Decodes standard or URL-safe Base64 into bytes.
 *
 * ASCII whitespace is skipped. Padding is optional, and it must have the
 * right length when it is there. Leftover bits are ignored, as `atob` does.
 *
 * @example
 * decodeBase64Bytes({ text: "aGk=", urlSafe: false }) // Uint8Array of "hi"
 */
export function decodeBase64Bytes({
    text,
    urlSafe,
}: {
    text: string;
    urlSafe: boolean;
}): Uint8Array<ArrayBuffer> | undefined {
    const alphabet = urlSafe ? urlAlphabet : standardAlphabet;
    const compact = removeAsciiWhitespace(text);
    const digits = stripTrailingEquals(compact);
    const padding = compact.length - digits.length;
    if (digits.length % 4 === 1) return undefined;
    if (padding > 0 && padding !== (4 - (digits.length % 4)) % 4) {
        return undefined;
    }

    const bytes = new Uint8Array(Math.floor((digits.length * 3) / 4));
    let buffer = 0;
    let bits = 0;
    let position = 0;
    for (let index = 0; index < digits.length; index += 1) {
        const value = alphabet.indexOf(digits.charAt(index));
        if (value < 0) return undefined;

        buffer = (buffer << 6) | value;
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            bytes[position] = buffer >> bits;
            position += 1;
        }
    }

    return bytes;
}

/**
 * Decodes lowercase or uppercase hexadecimal into bytes.
 *
 * @example
 * decodeHexBytes("41") // Uint8Array [65]
 */
export function decodeHexBytes(
    text: string,
): Uint8Array<ArrayBuffer> | undefined {
    if (text.length % 2 !== 0) return undefined;

    const bytes = new Uint8Array(text.length / 2);
    for (let index = 0; index < bytes.length; index += 1) {
        const high = hexValue(text.charCodeAt(index * 2));
        const low = hexValue(text.charCodeAt(index * 2 + 1));
        if (high === undefined || low === undefined) return undefined;

        bytes[index] = (high << 4) | low;
    }

    return bytes;
}

/**
 * Removes the tabs, line breaks, form feeds and spaces of ASCII.
 *
 * @example
 * removeAsciiWhitespace("aG\r\nk=") // "aGk="
 */
export function removeAsciiWhitespace(text: string): string {
    return text.replace(/[\t\n\f\r ]+/g, "");
}

/**
 * Drops the `=` characters at the end of `text`.
 *
 * @example
 * stripTrailingEquals("aGk=") // "aGk"
 */
export function stripTrailingEquals(text: string): string {
    let end = text.length;
    while (end > 0 && text.charAt(end - 1) === "=") {
        end -= 1;
    }

    return text.slice(0, end);
}

/**
 * Returns `value` as bytes, writing text as UTF-8.
 *
 * @example
 * toBytes("A") // Uint8Array [65]
 */
export function toBytes(value: string | Uint8Array | ArrayBuffer): Uint8Array {
    if (typeof value === "string") return encodeUtf8(value);

    // Not `instanceof`, which fails for a buffer from another realm. A view of
    // wider numbers, which older TypeScript takes for an `ArrayBuffer`, is read
    // by its bytes.
    return ArrayBuffer.isView(value)
        ? new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
        : new Uint8Array(value);
}

/**
 * Encodes `text` as UTF-8 bytes.
 *
 * @example
 * encodeUtf8("A").length // 1
 */
export function encodeUtf8(text: string): Uint8Array {
    return new TextEncoder().encode(text);
}

/**
 * Decodes UTF-8 bytes. A byte order mark is text, so it is kept.
 *
 * @example
 * decodeUtf8(new Uint8Array([65])) // "A"
 */
export function decodeUtf8(bytes: Uint8Array): string | undefined {
    try {
        return new TextDecoder("utf-8", {
            fatal: true,
            ignoreBOM: true,
        }).decode(bytes);
    } catch {
        return undefined;
    }
}

/** The value of one hex digit, or `undefined` when it is not hex. */
function hexValue(code: number): number | undefined {
    if (code >= 48 && code <= 57) return code - 48;
    if (code >= 65 && code <= 70) return code - 55;
    if (code >= 97 && code <= 102) return code - 87;

    return undefined;
}
