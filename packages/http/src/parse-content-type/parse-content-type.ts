import {
    isToken,
    readParameters,
    splitUnquoted,
} from "../utils/header-text.util.js";
import type { ContentTypeEntryType } from "./parse-content-type.type.js";

/**
 * Reads a `Content-Type` value: the media type, its suffix, `charset`,
 * `boundary` and every parameter.
 *
 * The type, subtype, charset and parameter names are lowercased; other values
 * keep their case. A quoted value may hold `;`. The first of a repeated
 * parameter is kept, and a parameter that is not `name=value` is left out.
 * Text with no `type/subtype` gives `undefined`. Nothing throws.
 * Unlike `content-type`, bad text is not an error.
 *
 * @example
 * parseContentType("Text/HTML; Charset=UTF-8")
 * // { mediaType: "text/html", type: "text", subtype: "html", charset: "utf-8", parameters: { charset: "UTF-8" } }
 * parseContentType("application/problem+json")?.suffix // "json"
 * parseContentType("json") // undefined
 * @see {@link isJsonMimeType} Tells whether a type holds JSON.
 * @see {@link getMimeType} Returns the type for a file name.
 */
export function parseContentType(
    value: string,
): ContentTypeEntryType | undefined {
    const [head = "", ...rest] = splitUnquoted(value, ";");
    const mediaType = head.trim().toLowerCase();
    const slash = mediaType.indexOf("/");
    const type = mediaType.slice(0, slash);
    const subtype = mediaType.slice(slash + 1);
    if (slash === -1 || !isToken(type) || !isToken(subtype)) return undefined;

    const parameters = readParameters(rest);
    const plus = subtype.lastIndexOf("+");
    const { charset, boundary } = parameters;

    return {
        mediaType,
        type,
        subtype,
        ...(plus === -1 ? {} : { suffix: subtype.slice(plus + 1) }),
        ...(charset === undefined ? {} : { charset: charset.toLowerCase() }),
        ...(boundary === undefined ? {} : { boundary }),
        parameters,
    };
}
