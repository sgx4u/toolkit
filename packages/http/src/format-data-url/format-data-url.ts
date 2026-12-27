import { encodeBase64 } from "@sgx4u/string";
import { encodePercent } from "../utils/percent.util.js";
import type { FormatDataUrlArgumentsType } from "./format-data-url.type.js";

/**
 * Writes a `data:` URL from text or bytes.
 *
 * A `text/` type of text without a charset gets `;charset=utf-8`, so a browser
 * does not read it as ASCII.
 *
 * @throws {RangeError} When `mediaType` holds a comma, `#` or a control
 * character, or ends in `;base64`.
 * @example
 * formatDataUrl({ data: "hi" }) // "data:text/plain;charset=utf-8;base64,aGk="
 * formatDataUrl({ data: new Uint8Array([137, 80]), mediaType: "image/png" }) // "data:image/png;base64,iVA="
 * formatDataUrl({ data: "<svg/>", mediaType: "image/svg+xml", encoding: "percent" }) // "data:image/svg+xml,%3Csvg%2F%3E"
 * @see {@link parseDataUrl} Reads a `data:` URL.
 */
export function formatDataUrl(
    formatDataUrlArguments: FormatDataUrlArgumentsType,
): string {
    const {
        data,
        mediaType = typeof data === "string"
            ? "text/plain;charset=utf-8"
            : "application/octet-stream",
        encoding = "base64",
    } = formatDataUrlArguments;
    if (/[,#\p{Cc}]|;\s*base64\s*$/iu.test(mediaType)) {
        throw new RangeError(
            `formatDataUrl: mediaType must be a media type without ",", "#" or ";base64", received ${mediaType}`,
        );
    }

    const needsCharset =
        typeof data === "string" &&
        /^text\//i.test(mediaType) &&
        !/;\s*charset=/i.test(mediaType);
    const type = needsCharset ? `${mediaType};charset=utf-8` : mediaType;

    return encoding === "base64"
        ? `data:${type};base64,${encodeBase64(data)}`
        : `data:${type},${writePercent(data)}`;
}

/** Percent-encodes text or bytes. */
function writePercent(data: string | Uint8Array | ArrayBuffer): string {
    if (typeof data === "string") return encodePercent(data);

    return Array.from(new Uint8Array(data), (byte) => {
        const character = String.fromCharCode(byte);

        return /[\w.!~*'()-]/.test(character)
            ? character
            : `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
    }).join("");
}
