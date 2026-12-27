import { placeholderOrigin, readUrl } from "../utils/url-text.util.js";
import type { MatchesUrlPatternArgumentsType } from "./matches-url-pattern.type.js";

/** One pattern, read into what a URL must have. */
type UrlPatternType = {
    protocol: string;
    labels: string[];
    port: string;
    segments: string[] | undefined;
};

/**
 * Reports whether a URL fits one of the patterns of an allowlist.
 *
 * Use it for image hosts, webhook targets, preview deployments and CORS
 * origins. The scheme, the host and the port must fit: `*.example.com` allows
 * `a.example.com`, never `evil-example.com`, `example.com` or
 * `a.b.example.com`. When the other labels of a host pattern are all numbers,
 * `*` stands for a number only, so `10.*.*.*` never allows `10.evil.co.uk`.
 * A pattern without a port allows only the default port.
 * Paths are compared as the platform writes them, after `.` and `..` are
 * resolved, and a trailing slash is ignored. A path with `..` hidden behind
 * an encoded slash, a URL with a user name or password, a relative reference
 * and text that is not a URL give `false`. The query and the fragment are not
 * compared.
 *
 * @throws {RangeError} When a pattern is not valid.
 * @example
 * matchesUrlPattern({ url: "https://cdn.example.com/files/a.png", patterns: ["https://*.example.com/files/**"] }) // true
 * matchesUrlPattern({ url: "https://evil-example.com/", patterns: ["https://*.example.com"] }) // false
 * matchesUrlPattern({ url: "http://localhost:5173", patterns: ["http://localhost:*"] }) // true
 * @see {@link matchPathPattern} Reads parameters from a path.
 * @see {@link isExternalUrl} Compares exact origins.
 * @see {@link getRegistrableDomain} Finds the site a host belongs to.
 */
export function matchesUrlPattern(
    matchesUrlPatternArguments: MatchesUrlPatternArgumentsType,
): boolean {
    const { url, patterns } = matchesUrlPatternArguments;
    const read = patterns.map(readPattern);
    const target = readUrl(url);
    if (target === undefined || target.username || target.password) {
        return false;
    }

    const labels = target.hostname.toLowerCase().split(".");
    const segments = readSegments(target.pathname);
    if (segments.some(isHiddenParent)) return false;

    return read.some(
        (pattern) =>
            pattern.protocol === target.protocol &&
            (pattern.port === "*" || pattern.port === target.port) &&
            pattern.labels.length === labels.length &&
            matchesHost(pattern.labels, labels) &&
            (pattern.segments === undefined ||
                matchesWildcard({
                    pattern: pattern.segments,
                    items: segments,
                    star: "**",
                    matches: matchesSegment,
                })),
    );
}

/** Reads one pattern, or throws for one that is not valid. */
function readPattern(pattern: string): UrlPatternType {
    const match =
        /^([a-z][a-z\d+.-]*):\/\/(\[[^\]]*\]|[^/?#:@[\]\\]+)(?::(\*|\d+))?(\/[^?#]*)?$/i.exec(
            pattern,
        );
    const [, scheme = "", host = "", port, path] = match ?? [];
    // `URL` drops the trailing dot of an address. An IPv6 address is one label,
    // also when it ends in an IPv4 form with dots.
    const written = host.startsWith("[")
        ? [host]
        : (isAddress(host.split(".")) ? host.replace(/\.$/, "") : host).split(
              ".",
          );
    // `URL` never sees a `*`: a browser writes it as `%2A` in a host, so a
    // plain label stands in for it while the host is read. In an address it is
    // a number, since `URL` refuses `192.168.any.1`.
    const standIn = isAddress(written) ? "1" : "any";
    const probe =
        match === null || written.some(isBadLabel)
            ? undefined
            : readUrl(
                  `${scheme}://${written.map((label) => (label === "*" ? standIn : label)).join(".")}${port === undefined || port === "*" ? "" : `:${port}`}`,
              );
    const labels = probe?.hostname
        .toLowerCase()
        .split(".")
        .map((label, index) => (written[index] === "*" ? "*" : label));
    // `URL` writes a short address such as `10.*.1` with four labels.
    if (probe === undefined || labels?.length !== written.length) {
        throw new RangeError(
            `matchesUrlPattern: patterns must be such as https://*.example.com/files/**, received ${pattern}`,
        );
    }

    return {
        protocol: probe.protocol,
        labels,
        port: port === "*" ? "*" : probe.port,
        segments:
            path === undefined
                ? undefined
                : readSegments(new URL(`${placeholderOrigin}${path}`).pathname),
    };
}

/**
 * Whether a label of a pattern has a `*` that is not the whole label, or a
 * `%` or a space, which a browser accepts in a host and Node does not.
 */
function isBadLabel(label: string): boolean {
    return label !== "*" && /[*%\s]/.test(label);
}

/**
 * Whether the labels of a host fit those of a pattern, which has as many. In
 * an address such as `10.*.*.*`, a `*` is a number, never part of a name.
 */
function matchesHost(pattern: string[], labels: string[]): boolean {
    const wildcard = isAddress(pattern) ? /^\d+$/ : /./;

    return pattern.every((label, index) =>
        label === "*" ? wildcard.test(labels[index]!) : label === labels[index],
    );
}

/** Whether the labels a pattern writes out are all numbers. */
function isAddress(pattern: string[]): boolean {
    const written = pattern.filter((label) => label !== "*");

    // The empty label is the one a trailing dot makes.
    return written.length > 0 && written.every((label) => /^\d*$/.test(label));
}

/** The segments of a path, without the one a trailing slash makes. */
function readSegments(pathname: string): string[] {
    const segments = pathname.slice(1).split("/");
    if (segments.at(-1) === "") segments.pop();

    return segments;
}

/** Whether a server that decodes `%2F` would find `..` in the segment. */
function isHiddenParent(segment: string): boolean {
    // Not `decodePercent`: one escape that is not UTF-8 would hide the rest.
    const parts = segment.replaceAll(/%2e/gi, ".").split(/%2f|%5c|[/\\]/i);

    return parts.length > 1 && parts.includes("..");
}

/** Whether a segment fits a segment of a pattern, where `*` is any text. */
function matchesSegment(pattern: string, segment: string): boolean {
    if (!pattern.includes("*")) return pattern === segment;

    return (
        segment !== "" &&
        matchesWildcard({
            pattern,
            items: segment,
            star: "*",
            matches: (a, b) => a === b,
        })
    );
}

/**
 * Whether the items fit the pattern, where `star` stands for any number of
 * them. It goes back only to the last star, so it cannot blow up.
 */
function matchesWildcard({
    pattern,
    items,
    star,
    matches,
}: {
    pattern: ArrayLike<string>;
    items: ArrayLike<string>;
    star: string;
    matches: (pattern: string, item: string) => boolean;
}): boolean {
    let patternIndex = 0;
    let itemIndex = 0;
    let starIndex = -1;
    let resumeIndex = 0;

    while (itemIndex < items.length) {
        const expected = pattern[patternIndex];
        if (expected === star) {
            starIndex = patternIndex;
            resumeIndex = itemIndex;
            patternIndex += 1;
        } else if (
            expected !== undefined &&
            matches(expected, items[itemIndex]!)
        ) {
            patternIndex += 1;
            itemIndex += 1;
        } else if (starIndex !== -1) {
            patternIndex = starIndex + 1;
            resumeIndex += 1;
            itemIndex = resumeIndex;
        } else {
            return false;
        }
    }
    while (pattern[patternIndex] === star) patternIndex += 1;

    return patternIndex === pattern.length;
}
