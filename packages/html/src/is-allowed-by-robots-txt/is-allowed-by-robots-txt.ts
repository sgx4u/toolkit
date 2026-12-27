import { getRobotsTxtGroup } from "../get-robots-txt-group/get-robots-txt-group.js";
import type { RobotsTxtRuleType } from "../parse-robots-txt/parse-robots-txt.type.js";
import { parseHttpUrl } from "../utils/http-url.util.js";
import { assertUserAgentToken } from "../utils/product-token.util.js";
import {
    normalizeRobotsTxtPath,
    normalizeRobotsTxtRulePath,
} from "../utils/robots-txt-path.util.js";
import type { IsAllowedByRobotsTxtArgumentsType } from "./is-allowed-by-robots-txt.type.js";

/** Stands for the origin of a URL given as a path. */
const placeholderOrigin = "http://placeholder.invalid";

/**
 * Says whether a robots.txt file lets a crawler fetch a URL, by the rules of
 * RFC 9309.
 *
 * The group that applies is the one `getRobotsTxtGroup` gives. The longest
 * rule that matches the path and query wins, and `allow` wins a tie. Matching
 * is case sensitive. `*` in a rule matches any characters and a final `$` the
 * end of the URL. A character and its percent escape match when the character
 * is not reserved: `%62%61%7A` matches `baz` and `%E3%83%84` matches `ツ`, but
 * `%2F` does not match `/`. The URL is resolved first, so `/a/../b` is checked
 * as `/b`.
 *
 * The path `/robots.txt` is always allowed, and so is a URL that no group or
 * rule matches. The function does not check that the URL is on the site the
 * file came from.
 *
 * @returns `false` also when `url` is neither an absolute `http` or `https`
 * URL nor a path that starts with `/`.
 * @throws {RangeError} When `userAgent` is not `*` or a product token.
 *
 * @example
 * const robotsTxt = parseRobotsTxt("User-agent: *\nDisallow: /docs\nAllow: /docs/*.html$");
 * isAllowedByRobotsTxt({ robotsTxt, url: "https://a.com/docs/a.html", userAgent: "ExampleBot" });
 * // true
 * isAllowedByRobotsTxt({ robotsTxt, url: "https://a.com/docs/a.html?x=1", userAgent: "ExampleBot" });
 * // false
 *
 * @see {@link parseRobotsTxt}
 * @see {@link getRobotsTxtGroup}
 */
export function isAllowedByRobotsTxt({
    robotsTxt,
    url,
    userAgent,
}: IsAllowedByRobotsTxtArgumentsType): boolean {
    assertUserAgentToken("isAllowedByRobotsTxt", userAgent);
    const parsed = parseHttpUrl(
        url.startsWith("/") ? `${placeholderOrigin}${url}` : url,
    );
    if (parsed === undefined) return false;
    if (normalizeRobotsTxtPath(parsed.pathname) === "/robots.txt") return true;
    const group = getRobotsTxtGroup({ robotsTxt, userAgent });

    return (
        group === undefined || isPathAllowed(readTarget(parsed), group.rules)
    );
}

/** The path and query of a URL in the spelling rules are compared with. */
function readTarget({ href, pathname, search }: URL): string {
    // `search` leaves out a `?` that nothing follows.
    const isEmptyQuery =
        search === "" && (href.split("#", 1)[0] ?? "").endsWith("?");

    return normalizeRobotsTxtPath(
        `${pathname}${search}${isEmptyQuery ? "?" : ""}`,
    )
        .replaceAll("*", "%2A")
        .replaceAll("$", "%24");
}

/** Applies the longest rule that matches, `allow` first among equals. */
function isPathAllowed(path: string, rules: RobotsTxtRuleType[]): boolean {
    let isAllowed = true;
    let longest = 0;
    for (const rule of rules) {
        const pattern = normalizeRobotsTxtRulePath(rule.path);
        const isBetter =
            pattern.length > longest ||
            (pattern.length === longest && rule.type === "allow");
        if (isBetter && isPatternMatch(pattern, path)) {
            isAllowed = rule.type === "allow";
            longest = pattern.length;
        }
    }

    return isAllowed;
}

/**
 * Whether a normalised rule matches the start of a path, or all of it when the
 * rule ends in `$`. The pieces between wildcards are found from left to right,
 * each at its first place.
 */
function isPatternMatch(pattern: string, path: string): boolean {
    const isAnchored = pattern.endsWith("$");
    const [first = "", ...rest] = (
        isAnchored ? pattern.slice(0, -1) : pattern
    ).split("*");
    if (!path.startsWith(first)) return false;
    const last = rest.pop();
    if (last === undefined) return !isAnchored || path.length === first.length;

    let index = first.length;
    for (const piece of rest) {
        const found = path.indexOf(piece, index);
        if (found === -1) return false;
        index = found + piece.length;
    }

    return isAnchored
        ? path.length - last.length >= index && path.endsWith(last)
        : path.includes(last, index);
}
