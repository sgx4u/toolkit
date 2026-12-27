import { cleanUrlText, readUrl } from "../utils/url-text.util.js";
import type { SafeUrlArgumentsType } from "./is-safe-url-scheme.type.js";

/**
 * Reports whether the scheme of a URL is safe to put in a link.
 *
 * The URL is read as a browser reads it, so tabs, line breaks, leading
 * control characters and upper case cannot hide `javascript:`. A relative
 * reference has no scheme and gives `true`, also `//host`, which can leave
 * your site. `localhost:3000` without `//` gives `false`, since a browser
 * reads it as the scheme `localhost` in a link. Text with a scheme that the
 * platform cannot read gives `false`.
 *
 * @example
 * isSafeUrlScheme("https://example.com") // true
 * isSafeUrlScheme("java\nscript:alert(1)") // false
 * isSafeUrlScheme({ url: "ftp://example.com", allowedSchemes: ["ftp"] }) // true
 * @see {@link sanitizeUrl} Gives a URL that is safe to use.
 * @see {@link matchesUrlPattern} Also limits the host.
 */
export function isSafeUrlScheme(input: string | SafeUrlArgumentsType): boolean {
    const { url, allowedSchemes = ["http", "https", "mailto", "tel"] } =
        typeof input === "string" ? { url: input } : input;
    const text = cleanUrlText(url);
    if (!/^[a-z][a-z\d+.-]*:/i.test(text)) return true;

    const scheme = readUrl(text)?.protocol.slice(0, -1);

    return (
        scheme !== undefined &&
        scheme !== "javascript" &&
        scheme !== "vbscript" &&
        allowedSchemes.some(
            (allowed) => allowed.replace(/:$/, "").toLowerCase() === scheme,
        )
    );
}
