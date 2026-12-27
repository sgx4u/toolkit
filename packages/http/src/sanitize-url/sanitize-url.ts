import { isSafeUrlScheme } from "../is-safe-url-scheme/is-safe-url-scheme.js";
import type { SafeUrlArgumentsType } from "../is-safe-url-scheme/is-safe-url-scheme.type.js";
import { cleanUrlText } from "../utils/url-text.util.js";

/**
 * Gives a URL that is safe to put in a link, or `about:blank`.
 *
 * A URL that passes {@link isSafeUrlScheme} is returned as a browser reads
 * it: without tabs and line breaks, and without spaces and control characters
 * at its ends. It is not encoded otherwise, and it is not escaped for HTML.
 * A relative reference such as `/about` is returned too. It does not limit
 * the host, so `//host` passes.
 *
 * @example
 * sanitizeUrl("/about") // "/about"
 * sanitizeUrl(" https://example.com ") // "https://example.com"
 * sanitizeUrl("JavaScript:alert(1)") // "about:blank"
 * @see {@link isSafeUrlScheme} Checks without changing the text.
 */
export function sanitizeUrl(input: string | SafeUrlArgumentsType): string {
    const url = typeof input === "string" ? input : input.url;

    return isSafeUrlScheme(input) ? cleanUrlText(url) : "about:blank";
}
