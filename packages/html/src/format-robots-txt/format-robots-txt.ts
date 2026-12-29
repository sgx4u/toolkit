import {
    maximumCrawlDelay,
    maximumRobotsTxtLength,
} from "../constants/robots-txt.constant.js";
import type { RobotsTxtGroupType } from "../parse-robots-txt/parse-robots-txt.type.js";
import { parseHttpUrl } from "../utils/http-url.util.js";
import { isUserAgentToken } from "../utils/product-token.util.js";
import { normalizeRobotsTxtRulePath } from "../utils/robots-txt-path.util.js";
import type { FormatRobotsTxtArgumentsType } from "./format-robots-txt.type.js";

/** A character that would end a rule or the line it is on. */
const unwritablePathPattern = /[#\p{Cc}]/u;

/**
 * Writes a robots.txt file that `parseRobotsTxt` reads back.
 *
 * Each group is its `User-agent` lines, its `Crawl-delay` and its rules, with
 * a blank line between groups. A group without rules gets an empty
 * `Disallow:`, so that it does not merge with the next one. Sitemaps come
 * last. Every line ends in `\n`, and nothing to write gives `""`.
 *
 * Paths are written with the percent escapes they are compared with, so
 * `/café` is written as `/caf%C3%A9`, and `crawlDelay` with at most 3
 * decimals.
 *
 * @throws {RangeError} When a group has no user agent; a user agent is not `*`
 * or a product token; a path does not start with `/` or `*`, or holds `#` or a
 * control character, or would be read back as another path, as `/%%341` would
 * (written `/%41`, read as `/A`); a `crawlDelay` is not from 0 to
 * 1,000,000,000; a sitemap is not an absolute `http` or `https` URL without
 * `#`; or the text is longer than the 512,000 characters that are read.
 *
 * @example
 * formatRobotsTxt({
 *     groups: [{ userAgents: ["*"], rules: [{ type: "disallow", path: "/admin" }] }],
 *     sitemaps: ["https://a.com/s.xml"],
 * });
 * // "User-agent: *\nDisallow: /admin\n\nSitemap: https://a.com/s.xml\n"
 * @example
 * formatRobotsTxt({ groups: [{ userAgents: ["GPTBot"], rules: [] }] });
 * // "User-agent: GPTBot\nDisallow:\n"
 *
 * @see {@link parseRobotsTxt}
 */
export function formatRobotsTxt({
    groups,
    sitemaps = [],
}: FormatRobotsTxtArgumentsType): string {
    const blocks = groups.map(writeGroup);
    if (sitemaps.length > 0) {
        blocks.push(sitemaps.map(writeSitemapLine).join("\n"));
    }

    const text = blocks.length === 0 ? "" : `${blocks.join("\n\n")}\n`;
    if (text.length > maximumRobotsTxtLength) {
        throw new RangeError(
            `formatRobotsTxt: groups must be at most ${String(maximumRobotsTxtLength)} characters when written, received ${String(text.length)}`,
        );
    }

    return text;
}

/** The lines of one group, without the final line break. */
function writeGroup(group: RobotsTxtGroupType, index: number): string {
    const argument = `groups[${String(index)}]`;
    const { userAgents, rules, crawlDelay } = group;
    if (userAgents.length === 0) {
        throw new RangeError(
            `formatRobotsTxt: ${argument}.userAgents must be a list of at least one user agent, received an empty list`,
        );
    }

    const lines = userAgents.map((userAgent) => {
        if (!isUserAgentToken(userAgent)) {
            throw new RangeError(
                `formatRobotsTxt: ${argument}.userAgents must be "*" or product tokens, received ${JSON.stringify(userAgent)}`,
            );
        }

        return `User-agent: ${userAgent}`;
    });
    if (crawlDelay !== undefined) {
        lines.push(writeCrawlDelay(crawlDelay, argument));
    }

    for (const rule of rules) lines.push(writeRule(rule, argument));
    if (rules.length === 0) lines.push("Disallow:");

    return lines.join("\n");
}

/** The `Crawl-delay` line. */
function writeCrawlDelay(crawlDelay: number, argument: string): string {
    if (!(crawlDelay >= 0 && crawlDelay <= maximumCrawlDelay)) {
        throw new RangeError(
            `formatRobotsTxt: ${argument}.crawlDelay must be from 0 to ${String(maximumCrawlDelay)}, received ${String(crawlDelay)}`,
        );
    }

    return `Crawl-delay: ${String(Number(crawlDelay.toFixed(3)))}`;
}

/** The `Allow` or `Disallow` line of one rule. */
function writeRule(
    { type, path }: RobotsTxtGroupType["rules"][number],
    argument: string,
): string {
    const isRooted = path.startsWith("/") || path.startsWith("*");
    if (!isRooted || unwritablePathPattern.test(path)) {
        throw new RangeError(
            `formatRobotsTxt: ${argument}.rules must have paths that start with "/" or "*" and hold no "#" or control character, received ${JSON.stringify(path)}`,
        );
    }

    const field = type === "allow" ? "Allow" : "Disallow";

    const written = normalizeRobotsTxtRulePath(path);
    // Decoding after a stray "%" can spell an escape that reads as another path.
    if (normalizeRobotsTxtRulePath(written) !== written) {
        throw new RangeError(
            `formatRobotsTxt: ${argument}.rules must have paths that are read back unchanged, with "%25" for a "%" that starts no escape, received ${JSON.stringify(path)}`,
        );
    }

    return `${field}: ${written}`;
}

/** The `Sitemap` line of one URL. */
function writeSitemapLine(sitemap: string, index: number): string {
    const url = parseHttpUrl(sitemap);
    if (url === undefined || url.href.includes("#")) {
        throw new RangeError(
            `formatRobotsTxt: sitemaps[${String(index)}] must be an absolute http(s) URL without "#", received ${JSON.stringify(sitemap)}`,
        );
    }

    return `Sitemap: ${url.href}`;
}
