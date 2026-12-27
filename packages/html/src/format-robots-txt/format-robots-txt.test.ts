import { describe, expect, it } from "vitest";
import { parseRobotsTxt } from "../parse-robots-txt/parse-robots-txt.js";
import { formatRobotsTxt } from "./format-robots-txt.js";

/** Writes a file with one group. */
function writeGroup(
    path: string,
    { userAgent = "*", crawlDelay = 0 } = {},
): string {
    return formatRobotsTxt({
        groups: [
            {
                userAgents: [userAgent],
                rules: [{ type: "allow", path }],
                crawlDelay,
            },
        ],
    });
}

describe("formatRobotsTxt", () => {
    it("writes groups and sitemaps", () => {
        expect(
            formatRobotsTxt({
                groups: [
                    {
                        userAgents: ["*"],
                        rules: [{ type: "disallow", path: "/admin" }],
                    },
                ],
                sitemaps: ["https://a.com/s.xml"],
            }),
        ).toBe(
            "User-agent: *\nDisallow: /admin\n\nSitemap: https://a.com/s.xml\n",
        );
    });

    it("writes an empty Disallow for a group without rules", () => {
        expect(
            formatRobotsTxt({
                groups: [{ userAgents: ["GPTBot"], rules: [] }],
            }),
        ).toBe("User-agent: GPTBot\nDisallow:\n");
    });

    it("writes nothing for nothing", () => {
        expect(formatRobotsTxt({ groups: [] })).toBe("");
        expect(
            formatRobotsTxt({
                groups: [],
                sitemaps: ["https://a.com/1", "https://a.com/é"],
            }),
        ).toBe("Sitemap: https://a.com/1\nSitemap: https://a.com/%C3%A9\n");
    });

    it("is read back as the same file", () => {
        const robotsTxt = {
            groups: [
                { userAgents: ["GPTBot", "AI2Bot"], rules: [] },
                {
                    userAgents: ["*"],
                    crawlDelay: 1.5,
                    rules: [
                        { type: "allow" as const, path: "/caf%C3%A9$" },
                        { type: "disallow" as const, path: "*.pdf" },
                    ],
                },
            ],
            sitemaps: ["https://a.com/s.xml"],
        };

        expect(parseRobotsTxt(formatRobotsTxt(robotsTxt))).toEqual(robotsTxt);
    });

    it("writes paths normalised", () => {
        expect(writeGroup("/a b/é%2f%61$x$")).toContain(
            "Allow: /a%20b/%C3%A9%2Fa%24x$\n",
        );
    });

    it("rounds the delay to 3 decimals", () => {
        expect(writeGroup("/", { crawlDelay: 1.23456 })).toContain(
            "Crawl-delay: 1.235\n",
        );
        expect(writeGroup("/", { crawlDelay: 1e-7 })).toContain(
            "Crawl-delay: 0\n",
        );
    });

    it.each(["", "Foo Bar", "a\nb", "Bot/1"])(
        "refuses the agent %j",
        (userAgent) => {
            expect(() => writeGroup("/", { userAgent })).toThrow(
                /^formatRobotsTxt: groups\[0\]\.userAgents must be/,
            );
        },
    );

    it("refuses a group without agents", () => {
        expect(() =>
            formatRobotsTxt({ groups: [{ userAgents: [], rules: [] }] }),
        ).toThrow(RangeError);
    });

    it.each(["", "a", "/a#b", "/a\nDisallow: /", "/\u0000", "/\u0085"])(
        "refuses the path %j",
        (path) => {
            expect(() => writeGroup(path)).toThrow(
                /^formatRobotsTxt: groups\[0\]\.rules must/,
            );
        },
    );

    it.each([-1, 1_000_000_001, Number.NaN, Number.POSITIVE_INFINITY])(
        "refuses the delay %s",
        (crawlDelay) => {
            expect(() => writeGroup("/", { crawlDelay })).toThrow(
                /^formatRobotsTxt: groups\[0\]\.crawlDelay must be/,
            );
        },
    );

    it.each(["/s.xml", "ftp://a.com/s.xml", "https://a.com/s.xml#a"])(
        "refuses the sitemap %j",
        (sitemap) => {
            expect(() =>
                formatRobotsTxt({ groups: [], sitemaps: [sitemap] }),
            ).toThrow(/^formatRobotsTxt: sitemaps\[0\] must be/);
        },
    );

    it.each(["/%%341", "/%%34%31"])(
        "refuses the path %j, which would be read back as another",
        (path) => {
            expect(() => writeGroup(path)).toThrow(
                /^formatRobotsTxt: groups\[0\]\.rules must have paths that are read back unchanged/,
            );
        },
    );

    it("refuses more than is read", () => {
        expect(() => writeGroup(`/${"a".repeat(512_000)}`)).toThrow(
            /at most 512000 characters/,
        );
    });
});
