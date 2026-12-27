import {
    decodeExtendedText,
    isToken,
    readParameters,
    splitUnquoted,
} from "../utils/header-text.util.js";
import type { ContentDispositionEntryType } from "./parse-content-disposition.type.js";

/**
 * Reads a `Content-Disposition` value: the disposition and the file name.
 *
 * The encoded `filename*` (RFC 8187) wins over `filename`; a `filename*` that
 * cannot be decoded is ignored. A quoted name may hold `;`, and `\` escapes
 * the next character. The name is data from outside and may hold `../`, so do
 * not use it as a path as it is. Text that does not start with a disposition
 * gives `undefined`. Nothing throws.
 * Unlike `content-disposition`, bad text is not an error.
 *
 * @example
 * parseContentDisposition("attachment; filename=\"a.txt\"; filename*=UTF-8''%E2%82%AC.txt")?.filename // "€.txt"
 * parseContentDisposition('form-data; name="avatar"; filename="me.png"')?.name // "avatar"
 * parseContentDisposition("filename=a.txt") // undefined
 * @see {@link formatContentDisposition} Writes one.
 */
export function parseContentDisposition(
    value: string,
): ContentDispositionEntryType | undefined {
    const [head = "", ...rest] = splitUnquoted(value, ";");
    const type = head.trim().toLowerCase();
    if (!isToken(type)) return undefined;

    const parameters = readParameters(rest);
    const extended = parameters["filename*"];
    const filename =
        (extended === undefined ? undefined : decodeExtendedText(extended)) ??
        parameters.filename;
    const { name } = parameters;

    return {
        type,
        ...(filename === undefined ? {} : { filename }),
        ...(name === undefined ? {} : { name }),
        parameters,
    };
}
