import { ID_ALPHABETS } from "../constants/id-alphabets.constant.js";
import { bytesToBigInt } from "../utils/bytes.util.js";

/** Characters written at once: 62 to this power is a safe `number`. */
const pieceWidth = 8;
/** 62 to the power of `pieceWidth`. */
const pieceBase = 218_340_105_584_896n;

/**
 * Encodes a number or bytes in Base62: digits, then uppercase, then lowercase
 * letters.
 *
 * A `bigint` is written without leading zeros. Bytes are read as one big-endian
 * number and padded with `0` to the width their length needs (16 bytes give 22
 * characters), so values of one length keep their order as text and can be read
 * back to the same bytes. That order is by character code, as `<` and `sort()`
 * compare. No bytes give empty text. Other libraries may put lowercase before
 * uppercase, and then their text reads differently. The time grows faster than
 * the length, so it suits ids and keys, not files. {@link decodeBase62} reads a
 * number of up to 10000 characters.
 *
 * @throws {RangeError} When a `bigint` is negative.
 * @example
 * encodeBase62(61n) // "z"
 * encodeBase62(1000000n) // "4C92"
 * encodeBase62(new Uint8Array([0, 1])) // "001"
 * @see {@link decodeBase62} Reads it back.
 * @see {@link encodeNumericId} Writes a number so that neighbours look unrelated.
 * @see {@link shortenUuid} Writes a UUID in Base62.
 */
export function encodeBase62(value: bigint | Uint8Array): string {
    if (typeof value === "bigint") {
        if (value < 0n) {
            throw new RangeError(
                `encodeBase62: value must be 0 or more, received ${value}`,
            );
        }

        return writeNumber(value);
    }
    if (value.length === 0) return "";

    const width = Math.ceil((value.length * 8) / Math.log2(62));

    return writeNumber(bytesToBigInt(value)).padStart(width, "0");
}

/** Writes a number that is 0 or more in Base62. */
function writeNumber(value: bigint): string {
    let text = "";
    // In pieces, because each step on a long `bigint` costs its whole length.
    for (let rest = value; rest > 0n; rest /= pieceBase) {
        let piece = Number(rest % pieceBase);
        for (let index = 0; index < pieceWidth; index += 1) {
            text = ID_ALPHABETS.base62.charAt(piece % 62) + text;
            piece = Math.floor(piece / 62);
        }
    }

    return text.replace(/^0+/, "") || "0";
}
