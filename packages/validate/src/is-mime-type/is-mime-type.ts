import { isHttpToken } from "../utils/http-token.util.js";

/**
 * Reports whether the text is a media type of `type/subtype`.
 *
 * Both tokens use the HTTP token alphabet. Parameters, spaces and a
 * trailing slash give `false`. Empty text gives `false`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * isMimeType("text/plain") // true
 * isMimeType("text") // false
 * @see {@link isDataUri} Checks a data URL, whose header may hold a media type.
 */
export function isMimeType(text: string): boolean {
    const parts = text.split("/");

    return parts.length === 2 && parts.every(isHttpToken);
}
