/*
 * The examples of RFC 9309, https://www.rfc-editor.org/rfc/rfc9309.
 * Figure 4 row 2, where the raw reserved characters of a query match their
 * escapes, is not followed: `%2F` and `/` stay different, as in Google's
 * parser.
 */
import { describe, expect, it } from "vitest";
import {
    getRobotsTxtGroup,
    isAllowedByRobotsTxt,
    parseRobotsTxt,
} from "./index.js";

/** Whether an agent may fetch a path of a file. */
function isAllowed(text: string, userAgent: string, path: string): boolean {
    return isAllowedByRobotsTxt({
        robotsTxt: parseRobotsTxt(text),
        userAgent,
        url: `https://example.com${path}`,
    });
}

/** The paths of the group of an agent. */
function readPaths(text: string, userAgent: string): string[] | undefined {
    return getRobotsTxtGroup({
        robotsTxt: parseRobotsTxt(text),
        userAgent,
    })?.rules.map(({ path }) => path);
}

const simple = `
User-Agent: *
Disallow: *.gif$
Disallow: /example/
Allow: /publications/

User-Agent: foobot
Disallow:/
Allow:/example/page.html
Allow:/example/allowed.gif

User-Agent: barbot
User-Agent: bazbot
Disallow: /example/page.html

User-Agent: quxbot

EOF
`;

describe("RFC 9309", () => {
    it("merges the groups of one product token (figure 2)", () => {
        expect(
            readPaths(
                "user-agent: ExampleBot\ndisallow: /foo\ndisallow: /bar\n\nuser-agent: ExampleBot\ndisallow: /baz",
                "ExampleBot",
            ),
        ).toEqual(["/foo", "/bar", "/baz"]);
    });

    it("applies the * group to an agent no group names (figure 3)", () => {
        expect(
            readPaths(
                "user-agent: *\ndisallow: /foo\ndisallow: /bar\n\nuser-agent: BazBot\ndisallow: /baz",
                "ExampleBot",
            ),
        ).toEqual(["/foo", "/bar"]);
    });

    it.each([
        ["/foo/bar?baz=quz", "/foo/bar?baz=quz"],
        ["/foo/bar?baz=", "/foo/bar?baz="],
        ["/foo/bar/ツ", "/foo/bar/%E3%83%84"],
        ["/foo/bar/%E3%83%84", "/foo/bar/%E3%83%84"],
        ["/foo/bar/%62%61%7A", "/foo/bar/baz"],
    ])("matches the rule %s to %s (figure 4)", (rule, path) => {
        expect(isAllowed(`User-agent: *\nDisallow: ${rule}`, "a", path)).toBe(
            false,
        );
    });

    it("reads the special characters (figure 5)", () => {
        const text =
            "User-agent: *\ndisallow: /\nallow: / # comment in line\n# comment on its own line\n";
        const exactly =
            "User-agent: *\ndisallow: /\nallow: /this/path/exactly$";
        const between = "User-agent: *\ndisallow: /\nallow: /this/*/exactly";

        expect(isAllowed(text, "a", "/x")).toBe(true);
        expect(isAllowed(exactly, "a", "/this/path/exactly")).toBe(true);
        expect(isAllowed(exactly, "a", "/this/path/exactly/")).toBe(false);
        expect(isAllowed(between, "a", "/this/a/b/exactly")).toBe(true);
        expect(isAllowed(between, "a", "/this/exactly")).toBe(false);
    });

    it.each([
        ["/path/file-with-a-%2A.html", "/path/file-with-a-*.html"],
        ["/path/foo-%24", "/path/foo-$"],
    ])("matches %s to %s (figure 6)", (rule, path) => {
        expect(isAllowed(`User-agent: *\nDisallow: ${rule}`, "a", path)).toBe(
            false,
        );
    });

    it.each([
        ["other", "/a/photo.gif", false],
        ["other", "/example/x", false],
        ["other", "/publications/x", true],
        ["other", "/publications/photo.gif", true],
        ["other", "/x", true],
        ["foobot", "/", false],
        ["foobot", "/example/page.html", true],
        ["foobot", "/example/allowed.gif", true],
        ["foobot", "/publications/", false],
        ["barbot", "/example/page.html", false],
        ["bazbot", "/example/page.html", false],
        ["bazbot", "/example/", true],
        ["quxbot", "/example/page.html", true],
    ])("answers %s for %s (section 5.1)", (userAgent, path, expected) => {
        expect(isAllowed(simple, userAgent, path)).toBe(expected);
    });

    it("uses the longest rule (section 5.2)", () => {
        const text =
            "User-Agent: foobot\nAllow: /example/page/\nDisallow: /example/page/disallowed.gif";

        expect(isAllowed(text, "foobot", "/example/page/disallowed.gif")).toBe(
            false,
        );
        expect(isAllowed(text, "foobot", "/example/page/other.gif")).toBe(true);
    });
});
