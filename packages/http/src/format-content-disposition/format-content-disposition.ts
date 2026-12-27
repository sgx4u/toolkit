import {
    encodeExtendedText,
    hasControlCharacter,
    isToken,
    quoteText,
} from "../utils/header-text.util.js";
import type { FormatContentDispositionArgumentsType } from "./format-content-disposition.type.js";

/**
 * Writes a `Content-Disposition` value for a download.
 *
 * A name in printable ASCII is written as `filename="…"`. Any other name also
 * gets `filename*` in UTF-8 (RFC 8187), which browsers prefer, and a
 * `filename` with the accents removed and `?` for the rest. A name with a line
 * break or another control character, or a `type` that is not one word, gives
 * `undefined`, so a header cannot be injected.
 *
 * @example
 * formatContentDisposition({ filename: "report.pdf" }) // 'attachment; filename="report.pdf"'
 * formatContentDisposition({ filename: "naïve €.txt", type: "inline" })
 * // "inline; filename=\"naive ?.txt\"; filename*=UTF-8''na%C3%AFve%20%E2%82%AC.txt"
 * formatContentDisposition({ filename: "a\r\nb" }) // undefined
 * @see {@link parseContentDisposition} Reads one.
 */
export function formatContentDisposition({
    filename,
    type = "attachment",
}: FormatContentDispositionArgumentsType): string | undefined {
    if (!isToken(type)) return undefined;
    if (filename === undefined) return type;
    if (hasControlCharacter(filename) || filename.includes("\t")) {
        return undefined;
    }

    // A long run of marks takes `normalize` seconds, so they go before it too.
    const ascii = filename
        .replace(/\p{Mark}/gu, "")
        .normalize("NFKD")
        .replace(/\p{Mark}/gu, "")
        .replace(/[^ -~]/gu, "?");
    // Some browsers decode `%41` in a plain name, so such a name is sent encoded too.
    const isPlain = ascii === filename && !/%[0-9A-Fa-f]{2}/.test(filename);
    const plain = `${type}; filename=${quoteText(ascii)}`;

    return isPlain
        ? plain
        : `${plain}; filename*=${encodeExtendedText(filename)}`;
}
