import { decodeQueryText, encodePercent } from "../utils/percent.util.js";
import {
    cleanUrlText,
    isHostWithPort,
    placeholderOrigin,
    readUrl,
    removeWwwPrefix,
    splitUrl,
    trimSlashes,
} from "../utils/url-text.util.js";
import type { NormalizeUrlArgumentsType } from "./normalize-url.type.js";

/** The settings of one call with their defaults. */
type NormalizeSettingsType = Required<Omit<NormalizeUrlArgumentsType, "url">>;

/**
 * Writes a URL in one canonical form, so URLs that mean the same compare
 * equal.
 *
 * The scheme and the host are written in lower case, a default port is
 * removed, `.` and `..` segments are resolved and the query is sorted by name,
 * with repeated names kept in their order. Escapes of letters, digits, `-`,
 * `.`, `_` and `~` are decoded, the others are written in upper case and a `%`
 * that starts no escape is written as `%25`. A `|` in a path is written as
 * `%7C`, so a browser and Node agree. An empty query, an empty fragment and
 * empty `&&` pairs are removed. A relative reference stays relative, and
 * `localhost:3000` and `//host` are hosts without a scheme, which keep any
 * port. A URL without a path, such as `mailto:`, is only read by the platform.
 * Text that is not a URL gives `undefined`.
 *
 * @example
 * normalizeUrl("HTTPS://Example.com:443/a/./b/../c?b=2&a=%7e") // "https://example.com/a/c?a=~&b=2"
 * normalizeUrl("/docs/../search?z=1&a=2#") // "/search?a=2&z=1"
 * normalizeUrl({ url: "http://www.example.com/a/", removeWww: true, trailingSlash: "remove" }) // "http://example.com/a"
 * @see {@link removeTrackingParameters} Removes tracking parameters first.
 * @see {@link formatUrlForDisplay} Writes a short form for people.
 */
export function normalizeUrl(
    input: string | NormalizeUrlArgumentsType,
): string | undefined {
    const {
        url,
        removeHash = false,
        removeWww = false,
        trailingSlash = "keep",
    } = typeof input === "string" ? { url: input } : input;
    const settings = { removeHash, removeWww, trailingSlash };
    const text = cleanUrlText(url);

    if (/^[a-z][a-z\d+.-]*:/i.test(text) && !isHostWithPort(text)) {
        return normalizeAbsolute(text, settings);
    }

    const { path, query, hash } = splitUrl(text);
    const forward = path.replaceAll("\\", "/");
    const kept = encodeEnd(forward);
    const suffix = writeSuffix({ query, hash, settings });
    if (forward.startsWith("//") || isHostWithPort(forward)) {
        const authority = normalizeAuthority(kept, settings);

        return authority === undefined ? undefined : `${authority}${suffix}`;
    }

    return `${normalizeRelativePath(kept, settings)}${suffix}`;
}

/** Normalizes a URL with a scheme. */
function normalizeAbsolute(
    text: string,
    settings: NormalizeSettingsType,
): string | undefined {
    const url = readUrl(text);
    if (url === undefined) return undefined;
    if (url.host === "" && !url.pathname.startsWith("/")) return url.href;

    // A scheme such as `redis:` keeps the capitals of a host, so they are
    // lowered here. An empty host is left alone: setting it would add `//`.
    if (url.hostname !== "") {
        const host = lowerHost(url.hostname);
        url.hostname = settings.removeWww ? removeWwwPrefix(host) : host;
    }

    url.username = normalizeEscapes(url.username);
    url.password = normalizeEscapes(url.password);
    url.pathname = writeSlash(normalizeEscapes(url.pathname), settings);
    // The setters drop one leading `?` or `#`, so each gets one of its own.
    url.search = withMark("?", normalizeQuery(url.search.slice(1)));
    url.hash = settings.removeHash
        ? ""
        : withMark("#", normalizeEscapes(url.hash.slice(1)));

    return url.href;
}

/**
 * Encodes the spaces and control characters that end a path before a query or
 * a fragment, which the platform would cut off a path read on its own.
 */
function encodeEnd(path: string): string {
    let end = path.length;
    while (end > 0 && path.charCodeAt(end - 1) <= 0x20) end -= 1;

    return `${path.slice(0, end)}${encodePercent(path.slice(end))}`;
}

/** Lower-cases a host and keeps its escapes in upper case. */
function lowerHost(host: string): string {
    return normalizeEscapes(normalizeEscapes(host).toLowerCase());
}

/** Writes the escapes of a text one way, and a stray `%` as `%25`. */
function normalizeEscapes(text: string): string {
    return text.replaceAll(/%([\da-f]{2})?/gi, (escape, hex?: string) => {
        if (hex === undefined) return "%25";
        const character = String.fromCharCode(Number.parseInt(hex, 16));

        return /[\w.~-]/.test(character) ? character : escape.toUpperCase();
    });
}

/**
 * Removes, adds or keeps the slash at the end of a path, and writes `|` as a
 * browser does.
 */
function writeSlash(
    text: string,
    { trailingSlash }: NormalizeSettingsType,
): string {
    const path = text.replaceAll("|", "%7C");
    if (trailingSlash === "add") {
        return path.endsWith("/") ? path : `${path}/`;
    }
    if (trailingSlash === "keep") return path;

    return trimSlashes(path) || path.slice(0, 1);
}

/** Sorts the pairs of an encoded query by name. */
function normalizeQuery(query: string): string {
    return query
        .split("&")
        .filter((pair) => pair !== "")
        .map((pair) => ({
            name: decodeQueryText(pair.split("=", 1)[0]!),
            pair: normalizeEscapes(pair),
        }))
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
        .map(({ pair }) => pair)
        .join("&");
}

/** The query and the fragment of a reference without a scheme. */
function writeSuffix({
    query = "",
    hash = "",
    settings,
}: {
    query: string | undefined;
    hash: string | undefined;
    settings: NormalizeSettingsType;
}): string {
    const url = new URL(placeholderOrigin);
    url.search = withMark("?", query);
    url.hash = settings.removeHash ? "" : withMark("#", hash);
    const search = normalizeQuery(url.search.slice(1));
    const fragment = normalizeEscapes(url.hash.slice(1));

    return `${withMark("?", search)}${withMark("#", fragment)}`;
}

/**
 * The text after its mark, or nothing for empty text. The URL setters drop one
 * leading mark, so a text that starts with its own keeps it.
 */
function withMark(mark: string, text: string): string {
    return text === "" ? "" : `${mark}${text}`;
}

/** Normalizes `//host/path` or `host:port/path`, without adding a scheme. */
function normalizeAuthority(
    text: string,
    settings: NormalizeSettingsType,
): string | undefined {
    const prefix = text.startsWith("//") ? "//" : "";
    const rest = text.slice(prefix.length);
    const secure = readUrl(`https://${rest}`);
    const plain = readUrl(`http://${rest}`);
    if (secure === undefined || plain === undefined) return undefined;

    // A port stays unless it is the default of the scheme it will get, which
    // is not known here: reading it twice keeps 80 and 443.
    const port = secure.port || plain.port;
    const name = normalizeEscapes(secure.username);
    const password = normalizeEscapes(secure.password);
    const user =
        name === "" && password === ""
            ? ""
            : `${name}${password === "" ? "" : `:${password}`}@`;
    const host = settings.removeWww
        ? removeWwwPrefix(secure.hostname)
        : secure.hostname;
    const path = writeSlash(normalizeEscapes(secure.pathname), settings);

    return `${prefix}${user}${host}${port === "" ? "" : `:${port}`}${path}`;
}

/** Normalizes a path that starts at the root or at the current folder. */
function normalizeRelativePath(
    path: string,
    settings: NormalizeSettingsType,
): string {
    if (path === "") return "";
    if (path.startsWith("/")) {
        const { pathname } = new URL(`${placeholderOrigin}${path}`);
        const written = writeSlash(normalizeEscapes(pathname), settings);

        // Two slashes at the start would name a host.
        return written.startsWith("//") ? `/.${written}` : written;
    }

    const { up, segments } = removeDotSegments(normalizeEscapes(path));
    const { pathname } = new URL(`${placeholderOrigin}/${segments.join("/")}`);
    const joined = `${"../".repeat(up)}${pathname.slice(1)}`;
    const written = joined === "" ? "" : writeSlash(joined, settings);
    if (written === "") return "./";

    // A leading slash or a colon would change what the text means.
    return /^(?:\/|[^/]*:)/.test(written) ? `./${written}` : written;
}

/** Resolves `.` and `..` of a relative path and counts the levels above it. */
function removeDotSegments(path: string): { up: number; segments: string[] } {
    const segments: string[] = [];
    let up = 0;
    let last = "";
    for (const segment of path.split("/")) {
        last = segment;
        if (segment === ".") continue;
        if (segment !== "..") segments.push(segment);
        else if (segments.length > 0) segments.pop();
        else up += 1;
    }

    if ((last === "." || last === "..") && segments.length > 0) {
        segments.push("");
    }

    return { up, segments };
}
