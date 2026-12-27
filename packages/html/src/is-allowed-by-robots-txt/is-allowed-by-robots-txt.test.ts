import { describe, expect, it } from "vitest";
import { parseRobotsTxt } from "../parse-robots-txt/parse-robots-txt.js";
import { isAllowedByRobotsTxt } from "./is-allowed-by-robots-txt.js";

/** Asks for one agent about a file given as its rules. */
function isAllowed(rules: string, url: string): boolean {
    return isAllowedByRobotsTxt({
        robotsTxt: parseRobotsTxt(`User-agent: *\n${rules}`),
        url,
        userAgent: "ExampleBot",
    });
}

describe("isAllowedByRobotsTxt", () => {
    it.each([
        ["https://a.com/docs/a.html", true],
        ["https://a.com/docs/a.html?x=1", false],
        ["https://a.com/docs/", false],
        ["https://a.com/other", true],
        ["/docs/a.html#part", true],
    ])("answers for %s", (url, expected) => {
        expect(isAllowed("Disallow: /docs\nAllow: /docs/*.html$", url)).toBe(
            expected,
        );
    });

    it("lets the longest rule win and allow win a tie", () => {
        expect(isAllowed("Allow: /a\nDisallow: /a/b", "/a/b")).toBe(false);
        expect(isAllowed("Disallow: /a/\nAllow: /a/", "/a/b")).toBe(true);
        expect(isAllowed("Allow: /a/\nDisallow: /a/", "/a/b")).toBe(true);
    });

    it.each([
        ["/$", "/", false],
        ["/$", "/a", true],
        ["/a*$", "/abc", false],
        ["/*ab$", "/ab", false],
        ["/a*a$", "/a", true],
        ["/a*a$", "/aa", false],
        ["/a*b*c", "/a-b-c-d", false],
        ["/a*b*c", "/a-c-b", true],
        ["/a*b*c$", "/abcbc", false],
        ["/a**b", "/a-b", false],
        ["*", "/anything", false],
        ["/x$y", "/x$y", false],
        ["/x$$", "/x$", false],
        ["/path/file-with-a-%2A.html", "/path/file-with-a-*.html", false],
        ["/path/file-with-a-%2a.html", "/path/file-with-a-b.html", true],
        ["/path/foo-%24", "/path/foo-$", false],
        ["/a%2Fb", "/a/b", true],
        ["/a/b", "/a%2Fb", true],
        ["/a%3Cd", "/a<d", false],
        ["/café", "/caf%c3%a9", false],
        ["/caf%C3%A9", "https://a.com/café", false],
        ["/a b", "/a%20b", false],
        ["/q?n=o'k", "/q?n=o'k", false],
        ["/100%", "/100%", false],
        ["/admin", "/public/../admin", false],
        ["/admin", "/public/%2e%2e/admin", false],
        ["/public/../admin", "/admin", true],
        ["//x", "//x/y", false],
        ["/x", "//x", true],
        ["/*?", "/page?", false],
        ["/*?", "/page", true],
        ["/*?", "/page#a?", true],
        ["/Admin", "/admin", true],
    ])("with Disallow: %s, %s is allowed: %s", (rule, url, expected) => {
        expect(isAllowed(`Disallow: ${rule}`, url)).toBe(expected);
    });

    it("never throws for a lone surrogate", () => {
        expect(isAllowed("Disallow: /\uD800", "/\uDC00")).toBe(false);
    });

    it("always allows /robots.txt", () => {
        expect(isAllowed("Disallow: /", "https://a.com/robots.txt")).toBe(true);
        expect(isAllowed("Disallow: /", "/robots%2Etxt?v=1")).toBe(true);
        expect(isAllowed("Disallow: /", "/robots.txt.bak")).toBe(false);
    });

    it.each(["", "a/b", "example.com/a", "ftp://a.com/", "mailto:a@a.com"])(
        "gives false for %j",
        (url) => {
            expect(isAllowed("", url)).toBe(false);
        },
    );

    it("allows everything with no group for the agent", () => {
        expect(
            isAllowedByRobotsTxt({
                robotsTxt: parseRobotsTxt("User-agent: Other\nDisallow: /"),
                url: "/a",
                userAgent: "ExampleBot",
            }),
        ).toBe(true);
    });

    it("refuses a whole User-Agent header", () => {
        expect(() =>
            isAllowedByRobotsTxt({
                robotsTxt: parseRobotsTxt(""),
                url: "/",
                userAgent: "Mozilla/5.0 (compatible; ExampleBot/0.1)",
            }),
        ).toThrow(/^isAllowedByRobotsTxt: userAgent must be/);
    });
});
