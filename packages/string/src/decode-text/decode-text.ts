import { decodeUtf8, toBytes } from "../utils/encoding.util.js";
import type { DecodeTextArgumentsType } from "./decode-text.type.js";

/** The characters of the bytes 80 to 9F in windows-1252. */
const windows1252Characters =
    "€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008DŽ\u008F\u0090‘’“”•–—˜™š›œ\u009DžŸ";

/**
 * Decodes the bytes of a text file whose encoding is not known, such as a CSV
 * file from a spreadsheet.
 *
 * A byte order mark names the encoding, UTF-8 or UTF-16, and is left out of
 * the text. Without one the bytes are read as UTF-8, and as
 * `fallbackEncoding` when they are not UTF-8. Bytes that the chosen encoding
 * cannot read become U+FFFD.
 *
 * Which single-byte encoding a file has cannot be known from its bytes, so
 * pass the one your users have when it is not windows-1252, the default of
 * Western European Windows. Bytes that are not text, such as an image, still
 * give text. Nothing throws and no input is mutated.
 *
 * @returns The text, or `undefined` when `fallbackEncoding` is needed and the
 * runtime does not know it.
 * @example
 * decodeText({ bytes: new Uint8Array([99, 97, 102, 195, 169]) }) // "café"
 * decodeText({ bytes: new Uint8Array([99, 97, 102, 233]) }) // "café"
 * decodeText({ bytes: new Uint8Array([233]), fallbackEncoding: "windows-1251" }) // "й"
 * @see {@link decodeBase64ToBytes} Reads the bytes of a Base64 text.
 */
export function decodeText({
    bytes,
    fallbackEncoding = "windows-1252",
}: DecodeTextArgumentsType): string | undefined {
    const input = toBytes(bytes);
    const marked = findMarkedEncoding(input);
    if (marked !== undefined) return new TextDecoder(marked).decode(input);

    return decodeUtf8(input) ?? decodeWith(input, fallbackEncoding);
}

/** The encoding that a byte order mark at the start of `bytes` names. */
function findMarkedEncoding(bytes: Uint8Array): string | undefined {
    const [first, second, third] = bytes;
    if (first === 0xef && second === 0xbb && third === 0xbf) return "utf-8";
    if (first === 0xff && second === 0xfe) return "utf-16le";
    if (first === 0xfe && second === 0xff) return "utf-16be";

    return undefined;
}

/** Decodes `bytes` with the encoding of `label`, if the runtime has it. */
function decodeWith(bytes: Uint8Array, label: string): string | undefined {
    let decoder: TextDecoder;
    try {
        decoder = new TextDecoder(label);
    } catch {
        return undefined;
    }

    const text = decoder.decode(bytes);
    if (decoder.encoding !== "windows-1252") return text;

    // Some versions of Node read these bytes as ISO-8859-1 control characters.
    return text.replace(
        /[\u0080-\u009F]/g,
        (character) =>
            windows1252Characters[character.charCodeAt(0) - 0x80] as string,
    );
}
