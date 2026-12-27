import { describe, expect, it } from "vitest";
import { parseRobotsTxt } from "./parse-robots-txt.js";

/** The rules of each group as `agents: rule, rule`. */
function summarize(text: string): string[] {
    return parseRobotsTxt(text).groups.map(
        ({ userAgents, rules }) =>
            `${userAgents.join(",")}: ${rules.map(({ type, path }) => `${type} ${path}`).join(", ")}`,
    );
}

describe("parseRobotsTxt", () => {
    it("reads groups, comments and sitemaps", () => {
        expect(
            parseRobotsTxt(
                "User-agent: *\nDisallow: /admin # private\nSitemap: https://a.com/s.xml",
            ),
        ).toEqual({
            groups: [
                {
                    userAgents: ["*"],
                    rules: [{ type: "disallow", path: "/admin" }],
                },
            ],
            sitemaps: ["https://a.com/s.xml"],
        });
    });

    it.each(["", "<html>", "Not found", "user-agent FooBot\ndisallow /"])(
        "finds nothing in %j",
        (text) => {
            expect(parseRobotsTxt(text)).toEqual({ groups: [], sitemaps: [] });
        },
    );

    it("reads every line ending, a byte order mark, any case and spaces", () => {
        expect(
            summarize(
                "\uFEFF  USER-agent : A\r\nAlLoW\t:\t/a\rDisallow:/b\n#Disallow: /c",
            ),
        ).toEqual(["A: allow /a, disallow /b"]);
    });

    it("keeps agents together across blank, unknown, sitemap and delay lines", () => {
        expect(
            summarize(
                "User-agent: A\n\nSitemap: /s.xml\nCrawl-delay: 2\nHost: a.com\nUser-agent: B\nDisallow: /x",
            ),
        ).toEqual(["A,B: disallow /x"]);
    });

    it("ends the agent list at a rule, even an empty one", () => {
        expect(
            summarize("User-agent: A\nDisallow:\nUser-agent: B\nDisallow: /"),
        ).toEqual(["A: ", "B: disallow /"]);
    });

    it.each([
        ["AI2Bot", "AI2Bot"],
        ["Googlebot/2.1", "Googlebot"],
        ["Foo Bar", "Foo"],
        ["Googlebot, Bingbot", "Googlebot"],
        ["Foo*", "Foo"],
        ["*", "*"],
        ["* # all", "*"],
        ["**", "*"],
        ["archive.org_bot", "archive.org_bot"],
    ])("reads the agent %j as %j", (written, name) => {
        expect(
            parseRobotsTxt(`User-agent: ${written}`).groups[0]?.userAgents,
        ).toEqual([name]);
    });

    it("drops a group without a name, with its rules", () => {
        expect(
            summarize(
                "User-agent:\nDisallow: /x\nCrawl-delay: 1\nUser-agent: B",
            ),
        ).toEqual(["B: "]);
    });

    it("keeps the other name of a group with an empty one", () => {
        expect(summarize("User-agent: /\nUser-agent: B\nDisallow: /x")).toEqual(
            ["B: disallow /x"],
        );
    });

    it("drops rules before a group, empty ones and ones with no start", () => {
        expect(
            summarize(
                "Disallow: /\nCrawl-delay: 1\nUser-agent: A\nDisallow: x\nAllow:\nDisallow: *.gif$\nAllow: /A%2fb",
            ),
        ).toEqual(["A: disallow *.gif$, allow /A%2fb"]);
    });

    it.each([
        ["5", 5],
        ["0", 0],
        [".5", 0.5],
        ["2.", 2],
        ["1000000000", 1_000_000_000],
        ["1000000001", undefined],
        ["-1", undefined],
        ["1e3", undefined],
        ["soon", undefined],
        ["", undefined],
    ])("reads the delay %j", (written, delay) => {
        expect(
            parseRobotsTxt(`User-agent: A\nCrawl-delay: ${written}`).groups[0]
                ?.crawlDelay,
        ).toBe(delay);
    });

    it("keeps the largest delay of a group", () => {
        expect(
            parseRobotsTxt(
                "User-agent: A\nCrawl-delay: 3\nCrawl-delay: 9\nCrawl-delay: 1",
            ).groups[0]?.crawlDelay,
        ).toBe(9);
    });

    it("keeps sitemaps as written, from anywhere in the file", () => {
        expect(
            parseRobotsTxt(
                "Sitemap: /a.xml\nUser-agent: A\nDisallow: /x\nsitemap: https://a.com/b.xml\nSitemap:",
            ).sitemaps,
        ).toEqual(["/a.xml", "https://a.com/b.xml"]);
    });

    it("reads whole lines within the first 512,000 characters", () => {
        const start = "User-agent: A\n";
        const rule = "Disallow: /last";
        const padding = (length: number) => `#${"x".repeat(length - 2)}\n`;
        const fits = `${start}${padding(512_000 - start.length - rule.length)}${rule}`;

        expect(summarize(fits)).toEqual(["A: disallow /last"]);
        expect(summarize(`${fits}\nDisallow: /more`)).toEqual([
            "A: disallow /last",
        ]);
        expect(summarize(`${fits}longer`)).toEqual(["A: "]);
        expect(summarize(`Sitemap: ${"x".repeat(600_000)}`)).toEqual([]);
        expect(
            parseRobotsTxt(`Sitemap: ${"x".repeat(600_000)}`).sitemaps,
        ).toEqual([]);
    });
});
