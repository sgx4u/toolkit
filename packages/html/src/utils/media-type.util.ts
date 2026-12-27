/**
 * The media type of a `type` attribute in lowercase and without parameters, or
 * `""` when there is none.
 *
 * @example
 * readMediaType("Text/HTML; charset=utf-8") // "text/html"
 */
export function readMediaType(type = ""): string {
    return type.split(";")[0]!.trim().toLowerCase();
}
