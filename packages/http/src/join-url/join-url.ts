import {
    cleanUrlText,
    splitUrl,
    writeUrlParts,
} from "../utils/url-text.util.js";

/**
 * Joins a base and path parts with exactly one slash between them.
 *
 * The first part is the base: a full URL, a host or a path. Its leading
 * slashes stay, and slashes and backslashes at the start of a later part are
 * removed, so after a base a later part cannot name the host. After an empty
 * base, leading slashes become one slash, but a part with a scheme, such as
 * `https://`, is kept as written. A trailing slash of the last path stays.
 * A base that is only a scheme, such as `https://`, `myapp://` or `file:///`,
 * keeps its slashes, so the next part follows them. After `file://`, a path
 * with a slash in front keeps one. Empty parts are skipped. The queries of all
 * parts are kept in order, after the path, and so is the last fragment. Tabs
 * and line breaks are removed, as a browser does, and so are spaces around the
 * base. The parts are not encoded and `..` is not resolved, so encode a value
 * from a user with `encodeURIComponent` or fill it in with
 * {@link formatPathPattern}.
 *
 * @example
 * joinUrl(["https://example.com/api/", "/users", "42"]) // "https://example.com/api/users/42"
 * joinUrl(["myapp://", "home"]) // "myapp://home"
 * joinUrl(["/", "//evil.com"]) // "/evil.com"
 * joinUrl(["https://example.com/api?key=1", "users?page=2"]) // "https://example.com/api/users?key=1&page=2"
 * @see {@link buildUrl} Also fills parameters and writes a query.
 */
export function joinUrl(parts: readonly string[]): string {
    let path = "";
    let hash: string | undefined;
    const queries: string[] = [];

    for (const [index, part] of parts.entries()) {
        const pieces = splitUrl(
            index === 0 ? cleanUrlText(part) : part.replaceAll(/[\t\n\r]/g, ""),
        );
        if (pieces.query !== undefined && pieces.query !== "") {
            queries.push(pieces.query);
        }

        hash = pieces.hash ?? hash;
        if (pieces.path !== "") {
            path =
                index === 0
                    ? pieces.path
                    : appendPath({ path, next: pieces.path });
        }
    }

    return writeUrlParts({
        path,
        query: queries.join("&") || undefined,
        hash,
    });
}

/** Appends one later part to the path with one slash between them. */
function appendPath({ path, next }: { path: string; next: string }): string {
    let start = 0;
    while (
        start < next.length &&
        (next.charCodeAt(start) <= 0x20 || "/\\".includes(next[start]!))
    ) {
        start += 1;
    }

    let end = path.length;
    while (end > 0 && "/\\".includes(path[end - 1]!)) end -= 1;

    const rest = next.slice(start);
    // A file URL has no host here, so an absolute path keeps its first slash.
    if (/^file:\/\/$/i.test(path) && start > 0) return `${path}/${rest}`;
    if (/^[a-z][a-z\d+.-]*:\/{2,}$/i.test(path)) return `${path}${rest}`;
    if (path === "") return /^[/\\]/.test(next) ? `/${rest}` : rest;

    return `${path.slice(0, end)}/${rest}`;
}
