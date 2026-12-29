import { decodeHexToBytes } from "@sgx4u/string";
import { ID_ALPHABETS } from "../constants/id-alphabets.constant.js";
import type { DecodeBase62ArgumentsType } from "./decode-base62.type.js";

const base62Pattern = /^[0-9A-Za-z]+$/;
/** Characters read at once: 62 to this power is a safe `number`. */
const pieceWidth = 8;
/** The most characters read as a number, which takes a few milliseconds. */
const maximumTextLength = 10_000;

/**
 * Decodes Base62 text to a number, or to bytes of a given length.
 *
 * Text alone gives a `bigint`, leading zeros allowed, for up to 10000
 * characters. With `byteLength` it gives that many big-endian bytes, and the
 * text must have the width `encodeBase62` writes for that length. Empty text,
 * longer text, any other character, a wrong width and a value too large for the
 * bytes give `undefined`; empty text with a `byteLength` of 0 gives no bytes.
 * The time grows faster than the length, so do not take a large `byteLength`
 * from outside.
 *
 * @throws {RangeError} When `byteLength` is not a whole number of 0 or more.
 * @decision Text alone is read up to 10000 characters, because a million would
 * block the thread for most of a minute. With `byteLength` the caller sets the
 * length, so there is no limit.
 * @example
 * decodeBase62("4C92") // 1000000n
 * decodeBase62({ text: "001", byteLength: 2 }) // Uint8Array [0, 1]
 * decodeBase62("a-b") // undefined
 * @see {@link encodeBase62} Writes Base62.
 */
export function decodeBase62(text: string): bigint | undefined;
export function decodeBase62(
    input: DecodeBase62ArgumentsType,
): Uint8Array<ArrayBuffer> | undefined;
export function decodeBase62(
    input: string | DecodeBase62ArgumentsType,
): bigint | Uint8Array<ArrayBuffer> | undefined {
    if (typeof input === "string") {
        return input.length > maximumTextLength ? undefined : readNumber(input);
    }

    const { byteLength, text } = input;
    if (!Number.isInteger(byteLength) || byteLength < 0) {
        throw new RangeError(
            `decodeBase62: byteLength must be a whole number of 0 or more, received ${byteLength}`,
        );
    }
    // Checked before reading, so long text for few bytes costs nothing.
    if (text.length !== Math.ceil((byteLength * 8) / Math.log2(62))) {
        return undefined;
    }
    if (byteLength === 0) return new Uint8Array(0);

    const value = readNumber(text);
    if (value === undefined) return undefined;

    const hex = value.toString(16);
    if (hex.length > byteLength * 2) return undefined;

    return decodeHexToBytes(hex.padStart(byteLength * 2, "0"));
}

/** Reads Base62 text as a number, or `undefined` when it is not Base62. */
function readNumber(text: string): bigint | undefined {
    if (!base62Pattern.test(text)) return undefined;

    let value = 0n;
    // In pieces, because each step on a long `bigint` costs its whole length.
    for (let start = 0; start < text.length; start += pieceWidth) {
        const piece = text.slice(start, start + pieceWidth);
        let pieceValue = 0;
        for (const character of piece) {
            pieceValue =
                pieceValue * 62 + ID_ALPHABETS.base62.indexOf(character);
        }

        value = value * 62n ** BigInt(piece.length) + BigInt(pieceValue);
    }

    return value;
}
