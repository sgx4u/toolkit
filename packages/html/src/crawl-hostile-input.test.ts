import { describe, expect, it } from "vitest";
import {
    formatRobotsTxt,
    formatSitemap,
    formatSitemapIndex,
    getRobotsTxtGroup,
    isAllowedByRobotsTxt,
    parseRobotsTxt,
    parseSitemap,
    splitSitemapUrls,
} from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at these sizes, so the limit tells that
 * apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;

/** Runs a call and fails when it takes too long. */
function inTime<Result>(call: () => Result): Result {
    const started = performance.now();
    const result = call();
    expect(performance.now() - started).toBeLessThan(timeLimitMs);

    return result;
}

const longUrl = `/${"a".repeat(100_000)}`;

describe("hostile input", () => {
    it.each([
        ["one rule of wildcards", `Disallow: /${"*a".repeat(256_000)}`],
        ["a rule of stars", `Disallow: /${"*".repeat(500_000)}b`],
        ["many wildcard rules", "Disallow: /*a*a*b\n".repeat(28_000)],
        ["an anchored piece", `Disallow: /*${"a".repeat(500_000)}b$`],
        ["many escapes", `Disallow: /${"é".repeat(500_000)}`],
    ])("answers for %s", (_name, rules) => {
        const robotsTxt = inTime(() =>
            parseRobotsTxt(`User-agent: *\n${rules}`),
        );

        inTime(() =>
            isAllowedByRobotsTxt({ robotsTxt, url: longUrl, userAgent: "a" }),
        );
    });

    it.each([
        "User-agent: a\n".repeat(100_000),
        "User-agent: a\nDisallow:\n".repeat(20_000),
        ": \n".repeat(200_000),
        "\n".repeat(600_000),
        "#".repeat(600_000),
        `User-agent: a${"*".repeat(500_000)}`,
        `User-agent: a\nCrawl-delay: ${"1".repeat(500_000)}x`,
        `${" ".repeat(500_000)}:`,
    ])("reads robots.txt %#", (text) => {
        const robotsTxt = inTime(() => parseRobotsTxt(text));

        inTime(() => getRobotsTxtGroup({ robotsTxt, userAgent: "a" }));
    });

    it.each([
        `${"<a>".repeat(100_000)}${"</a>".repeat(100_000)}`,
        `<urlset>${"<url/>".repeat(100_000)}</urlset>`,
        `<urlset><url>${"<loc/>".repeat(100_000)}</url></urlset>`,
        `<urlset><url><loc>https://a.com/</loc><priority>${"1".repeat(1_000_000)}x</priority></url></urlset>`,
        `<${"a:".repeat(100_000)}/>`,
        "a\n".repeat(100_000),
        `a${" ".repeat(1_000_000)}a`,
    ])("reads a sitemap %#", (text) => {
        inTime(() => parseSitemap(text));
    });

    it("writes the largest files", () => {
        const urls = Array.from({ length: 50_000 }, (_, id) => ({
            url: `https://a.com/${String(id)}`,
        }));
        const rules = Array.from({ length: 25_000 }, () => ({
            type: "disallow" as const,
            path: "/é",
        }));

        inTime(() => formatSitemap(urls));
        inTime(() => formatSitemapIndex(urls));
        inTime(() => splitSitemapUrls(urls));
        inTime(() =>
            formatRobotsTxt({ groups: [{ userAgents: ["*"], rules }] }),
        );
    });
});
