import { decodePercent } from "../utils/percent.util.js";
import {
    cleanUrlText,
    isHostWithPort,
    placeholderOrigin,
    readUrl,
} from "../utils/url-text.util.js";

/**
 * Lists the decoded segments of the path of a URL.
 *
 * Takes a full URL or a relative reference. Empty segments, the query and the
 * fragment are left out, and `.` and `..` are resolved. `%20` and other escapes
 * are decoded, so a segment may hold a `/` written as `%2F`. A broken escape
 * stays as it is. `localhost:3000/a` is a host with a path, while
 * `example.com/a` without a scheme or a port is a relative path of two
 * segments. As in a browser, two slashes at the start name a host, so
 * `//users/42` has the one segment `42`. A URL without a path of segments, such
 * as `mailto:`, and text that is not a URL give `undefined`.
 *
 * @example
 * getPathSegments("https://example.com/docs/caf%C3%A9/?page=2") // ["docs", "café"]
 * getPathSegments("/a/./b/../c") // ["a", "c"]
 * getPathSegments("https://example.com") // []
 * getPathSegments("mailto:a@example.com") // undefined
 * @see {@link matchPathPattern} Reads named parameters from a path.
 */
export function getPathSegments(url: string): string[] | undefined {
    const text = cleanUrlText(url);
    const parsed = readUrl(
        isHostWithPort(text) ? `http://${text}` : text,
        `${placeholderOrigin}/`,
    );
    if (parsed === undefined || !parsed.pathname.startsWith("/")) {
        return parsed?.host ? [] : undefined;
    }

    return parsed.pathname
        .split("/")
        .filter((segment) => segment !== "")
        .map(decodePercent);
}
