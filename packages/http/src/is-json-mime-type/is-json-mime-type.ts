import { parseContentType } from "../parse-content-type/parse-content-type.js";

/**
 * Tells whether a media type holds JSON.
 *
 * `application/json`, `text/json` and every `+json` type do, with or without
 * parameters, in any case. Line-delimited JSON, such as `application/x-ndjson`,
 * does not, because the whole body is not one JSON value. Text that is not a
 * media type gives `false`. Nothing throws.
 *
 * @example
 * isJsonMimeType("application/json; charset=utf-8") // true
 * isJsonMimeType("application/problem+json") // true
 * isJsonMimeType("text/html") // false
 * @see {@link parseContentType} Reads the parts of a media type.
 * @see {@link isTextMimeType} Tells whether a type is text.
 */
export function isJsonMimeType(mimeType: string): boolean {
    const parsed = parseContentType(mimeType);

    return (
        parsed !== undefined &&
        (parsed.mediaType === "application/json" ||
            parsed.mediaType === "text/json" ||
            parsed.suffix === "json")
    );
}
