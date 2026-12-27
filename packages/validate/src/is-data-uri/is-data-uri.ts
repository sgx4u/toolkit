import { isBase64 } from "../is-base64/is-base64.js";
import { isMimeType } from "../is-mime-type/is-mime-type.js";

/** One parameter, such as `;charset=utf-8` or `;name="a;b"`. */
const parameterPattern =
    /;[\w!#$%&'*+.^`|~-]+=(?:[\w!#$%&'*+.^`|~-]+|"[^"]*")/y;

/**
 * Reports whether the text is a `data:` URL.
 *
 * The `data:` prefix is case-insensitive. The media type is optional.
 * Parameters use `name=value` or a quoted value, and a quoted value may
 * hold `;` and `,`. `;base64`, when present, is the last parameter and
 * the payload must pass `isBase64`, so it is standard Base64 padded to a
 * multiple of four characters. The payload may be empty. Nothing throws and no input is mutated.
 *
 * @example
 * isDataUri("data:text/plain,hi") // true
 * isDataUri("data:text/plain;base64,SGVsbG8=") // true
 * isDataUri("data:,") // true
 * isDataUri("https://x") // false
 * @see {@link isMimeType} Checks the media type a data URL may name.
 * @see {@link isBase64} Checks the payload of a Base64 data URL.
 */
export function isDataUri(text: string): boolean {
    const start = /^data:([^;,]*)/i.exec(text);
    if (start === null) return false;

    const [prefix, mediaType = ""] = start;
    if (mediaType !== "" && !isMimeType(mediaType)) return false;

    // One step for each parameter: a pattern that repeats a group throws when
    // the text has millions of them.
    let position = prefix.length;
    parameterPattern.lastIndex = position;
    while (parameterPattern.test(text)) position = parameterPattern.lastIndex;

    return text.slice(position, position + 8).toLowerCase() === ";base64,"
        ? isBase64(text.slice(position + 8))
        : text.charAt(position) === ",";
}
