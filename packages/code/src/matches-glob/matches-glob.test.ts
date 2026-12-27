import { describe, expect, it } from "vitest";
import { matchesGlob } from "./matches-glob.js";

describe("matchesGlob", () => {
    it("matches the documented glob cases", () => {
        expect(
            matchesGlob({ path: "src/index.ts", pattern: "src/**/*.ts" }),
        ).toBe(true);
        expect(
            matchesGlob({ path: "src/a/b.ts", pattern: "src/**/*.ts" }),
        ).toBe(true);
        expect(matchesGlob({ path: "a.js", pattern: "*.{js,mjs}" })).toBe(true);
        expect(matchesGlob({ path: ".env", pattern: "**/.env" })).toBe(true);
        expect(matchesGlob({ path: "docs/a.md", pattern: "docs/*.md" })).toBe(
            true,
        );
        expect(matchesGlob({ path: "a/b", pattern: "**" })).toBe(true);
        expect(matchesGlob({ path: "a/b", pattern: "a/**/b" })).toBe(true);
        expect(matchesGlob({ path: "a/x/b", pattern: "a/**/b" })).toBe(true);
        expect(matchesGlob({ path: "a/b/c", pattern: "a/**/b/**/c" })).toBe(
            true,
        );
        expect(matchesGlob({ path: ".hidden", pattern: "*" })).toBe(false);
        expect(matchesGlob({ path: ".hidden", pattern: ".*" })).toBe(true);
        expect(matchesGlob({ path: "a/b", pattern: ["*.ts", "a/*"] })).toBe(
            true,
        );
        expect(
            matchesGlob({
                path: ".hidden",
                pattern: "*",
                dot: true,
            }),
        ).toBe(true);
        expect(
            matchesGlob({
                path: "README.MD",
                pattern: "*.md",
                ignoreCase: true,
            }),
        ).toBe(true);
    });

    it("treats an unclosed class or brace as a literal", () => {
        expect(matchesGlob({ path: "a[b", pattern: "a[b" })).toBe(true);
        expect(matchesGlob({ path: "a{b", pattern: "a{b" })).toBe(true);
        expect(matchesGlob({ path: "[abc]", pattern: "\\[abc\\]" })).toBe(true);
        expect(matchesGlob({ path: "aa", pattern: "a[!b]" })).toBe(true);
        expect(matchesGlob({ path: "ab", pattern: "a[!b]" })).toBe(false);
    });

    it("matches one UTF-16 code unit, never / in a class, and an empty ** segment", () => {
        expect(matchesGlob({ path: "😀", pattern: "?" })).toBe(false);
        expect(matchesGlob({ path: "😀", pattern: "??" })).toBe(true);
        expect(matchesGlob({ path: "/", pattern: "[/]" })).toBe(false);
        expect(matchesGlob({ path: "a//b", pattern: "**" })).toBe(true);
    });

    it("lets a ** segment match only whole segments", () => {
        expect(matchesGlob({ path: "xfoo", pattern: "**/foo" })).toBe(false);
        expect(matchesGlob({ path: "x.env", pattern: "**/.env" })).toBe(false);
        expect(matchesGlob({ path: "a/b", pattern: "a/**/" })).toBe(false);
        expect(matchesGlob({ path: "foo", pattern: "**/foo" })).toBe(true);
        expect(matchesGlob({ path: "a/foo", pattern: "**/foo" })).toBe(true);
        expect(matchesGlob({ path: "a/b/foo", pattern: "**/foo" })).toBe(true);
        expect(matchesGlob({ path: "a/b/", pattern: "a/**/" })).toBe(true);
        expect(matchesGlob({ path: ".env", pattern: "**/.env" })).toBe(true);
    });

    it("treats ** after { or , as a whole segment", () => {
        expect(
            matchesGlob({ path: "foo/x/bar", pattern: "{**/foo,**/bar}" }),
        ).toBe(true);
        expect(matchesGlob({ path: "b.ts", pattern: "{**/*.ts,foo}" })).toBe(
            true,
        );
        expect(matchesGlob({ path: "foo", pattern: "{**/foo,**/bar}" })).toBe(
            true,
        );
        expect(matchesGlob({ path: "bar", pattern: "{foo,**/bar}" })).toBe(
            true,
        );
    });

    it("matches the empty path the way Node does", () => {
        expect(matchesGlob({ path: "", pattern: "**" })).toBe(true);
        expect(matchesGlob({ path: "", pattern: "*" })).toBe(false);
        expect(matchesGlob({ path: "", pattern: "?" })).toBe(false);
        expect(matchesGlob({ path: "", pattern: "{,a}" })).toBe(false);
        expect(matchesGlob({ path: "", pattern: "a/**" })).toBe(false);
    });

    it("requires a whole-segment * to match at least one character", () => {
        expect(matchesGlob({ path: "/", pattern: "*/*" })).toBe(false);
        expect(matchesGlob({ path: "a/", pattern: "a/*" })).toBe(false);
        expect(matchesGlob({ path: "/", pattern: "/*" })).toBe(false);
        expect(matchesGlob({ path: "a", pattern: "a*" })).toBe(true);
        expect(matchesGlob({ path: "ab", pattern: "a*" })).toBe(true);
    });

    it("agrees with Node on braces, empty paths, empty segments and slashes", () => {
        const cases: {
            path: string;
            pattern: string;
            dot?: boolean;
            expected: boolean;
        }[] = [
            { path: "foo/x/bar", pattern: "{**/foo,**/bar}", expected: true },
            { path: "foo", pattern: "{**/foo,**/bar}", expected: true },
            { path: "bar", pattern: "{**/foo,**/bar}", expected: true },
            { path: "x/foo", pattern: "{**/foo,**/bar}", expected: true },
            { path: "baz", pattern: "{**/foo,**/bar}", expected: false },
            { path: "b.ts", pattern: "{**/*.ts,foo}", expected: true },
            { path: "foo.ts", pattern: "{**/*.ts,foo}", expected: true },
            { path: "foo", pattern: "{**/*.ts,foo}", expected: true },
            { path: "x/b.ts", pattern: "{**/*.ts,foo}", expected: true },
            { path: "b.js", pattern: "{**/*.ts,foo}", expected: false },
            { path: "bar", pattern: "{foo,**/bar}", expected: true },
            { path: "x/bar", pattern: "{foo,**/bar}", expected: true },
            { path: "foo", pattern: "{foo,**/bar}", expected: true },
            { path: "b", pattern: "{**/b,a}", expected: true },
            { path: "a", pattern: "{**/b,a}", expected: true },
            { path: "", pattern: "**", expected: true },
            { path: "", pattern: "*", expected: false },
            { path: "", pattern: "?", expected: false },
            { path: "", pattern: "{,a}", expected: false },
            { path: "", pattern: "a/**", expected: false },
            { path: "", pattern: "**/*", expected: false },
            { path: "", pattern: "**/", expected: true },
            { path: "", pattern: "{*,**}", expected: true },
            { path: "", pattern: "{**,a}", expected: true },
            { path: "a", pattern: "{,a}", expected: true },
            { path: "/", pattern: "*/*", expected: false },
            { path: "/", pattern: "/*", expected: false },
            { path: "/", pattern: "*/", expected: false },
            { path: "/", pattern: "*", expected: false },
            { path: "/", pattern: "**", expected: true },
            { path: "a/", pattern: "a/*", expected: false },
            { path: "a/", pattern: "*/*", expected: false },
            { path: "a/b", pattern: "*/*", expected: true },
            { path: "/a", pattern: "*/*", expected: false },
            { path: "a", pattern: "a*", expected: true },
            { path: "ab", pattern: "a*", expected: true },
            { path: "a", pattern: "*a", expected: true },
            { path: "ba", pattern: "*a", expected: true },
            { path: "a/", pattern: "a/", expected: true },
            { path: "/", pattern: "/", expected: true },
            { path: "/a", pattern: "/**", expected: true },
            { path: "/", pattern: "/**", expected: true },
            { path: "a/", pattern: "**/", expected: true },
            { path: "/", pattern: "**/", expected: true },
            { path: "foo", pattern: "**/foo", expected: true },
            { path: "a/foo", pattern: "**/foo", expected: true },
            { path: "xfoo", pattern: "**/foo", expected: false },
            { path: "src/index.ts", pattern: "src/**/*.ts", expected: true },
            { path: "src/a/b.ts", pattern: "src/**/*.ts", expected: true },
            { path: "a.js", pattern: "*.{js,mjs}", expected: true },
            { path: ".env", pattern: "**/.env", expected: true },
            { path: ".hidden", pattern: "*", expected: false },
            { path: ".hidden", pattern: "*", dot: true, expected: true },
            { path: ".hidden", pattern: "**", expected: false },
            { path: ".hidden", pattern: "**", dot: true, expected: true },
            { path: "a/.b", pattern: "a/*", expected: false },
            { path: "a/.b", pattern: "a/*", dot: true, expected: true },
            { path: "a/.b", pattern: "a/**", expected: false },
            { path: "a/.b", pattern: "a/**", dot: true, expected: true },
            { path: ".env", pattern: "{**/.env,foo}", expected: true },
            { path: "docs/a.md", pattern: "docs/*.md", expected: true },
            { path: "a/b", pattern: "a/**/b", expected: true },
            { path: "a/x/b", pattern: "a/**/b", expected: true },
            { path: "a//b", pattern: "**", expected: true },
            { path: "a/b/", pattern: "a/**/", expected: true },
            { path: "a/b", pattern: "a/**/", expected: false },
            { path: "a", pattern: "a/**", expected: false },
            { path: "src", pattern: "src/**", expected: false },
            { path: "a/", pattern: "a/**", expected: true },
            { path: "a/b", pattern: "a/**", expected: true },
            { path: "a/b/c", pattern: "a/**", expected: true },
            { path: "src/", pattern: "src/**", expected: true },
            { path: "src/index.ts", pattern: "src/**", expected: true },
            { path: "a/b", pattern: "***", expected: false },
            { path: "ab", pattern: "***", expected: true },
            { path: "a/b", pattern: "a/***", expected: true },
            { path: "a", pattern: "a/***", expected: false },
            { path: "a/", pattern: "a/***", expected: false },
            { path: "a/b/c", pattern: "a/***", expected: false },
            { path: "", pattern: "***", expected: false },
            { path: "a", pattern: "***", expected: true },
            { path: "xfoo", pattern: "**{foo,bar}", expected: true },
            { path: "foo", pattern: "**{foo,bar}", expected: true },
            { path: "bar", pattern: "**{foo,bar}", expected: true },
            { path: "xbar", pattern: "**{foo,bar}", expected: true },
            { path: "a/foo", pattern: "**{foo,bar}", expected: false },
            { path: "a", pattern: "{**,x}/a", expected: true },
            { path: "x/a", pattern: "{**,x}/a", expected: true },
            { path: "foo/a", pattern: "{**,x}/a", expected: true },
            { path: "foo", pattern: "{**,x}/a", expected: false },
            { path: "xfoo", pattern: "{**foo,**bar}", expected: true },
            { path: "foo", pattern: "{**foo,**bar}", expected: true },
            { path: "a/foo", pattern: "{**foo,**bar}", expected: false },
            { path: "xfoo", pattern: "***{foo,bar}", expected: true },
            { path: "foo", pattern: "***{foo,bar}", expected: true },
            { path: "a/foo", pattern: "***{foo,bar}", expected: false },
            { path: "a/b", pattern: "****", expected: false },
            { path: "ab", pattern: "****", expected: true },
            { path: "abcd", pattern: "****", expected: true },
            { path: "a/", pattern: "***/", expected: true },
            { path: "a/b/", pattern: "***/", expected: false },
            { path: "foo", pattern: "***/foo", expected: false },
            { path: "a/foo", pattern: "***/foo", expected: true },
            { path: "xfoo", pattern: "***/foo", expected: false },
            { path: "xb", pattern: "***b", expected: true },
            { path: "b", pattern: "***b", expected: true },
            { path: "a/b", pattern: "***b", expected: false },
            { path: "foo", pattern: "**{foo,bar}foo", expected: false },
            { path: "foofoo", pattern: "**{foo,bar}foo", expected: true },
            { path: "xfoofoo", pattern: "**{foo,bar}foo", expected: true },
            { path: "barfoo", pattern: "**{foo,bar}foo", expected: true },
            { path: "foo", pattern: "**{foo,bar}/**", expected: false },
            { path: "foo/", pattern: "**{foo,bar}/**", expected: true },
            { path: "xfoo/a", pattern: "**{foo,bar}/**", expected: true },
            { path: "a", pattern: "{a,b}/**", expected: false },
            { path: "b/", pattern: "{a,b}/**", expected: true },
            { path: "b/c", pattern: "{a,b}/**", expected: true },
            { path: "c", pattern: "{a,b}/**", expected: false },
            { path: "foo", pattern: "**/{foo,bar}", expected: true },
            { path: "a/bar", pattern: "**/{foo,bar}", expected: true },
            { path: "xfoo", pattern: "**/{foo,bar}", expected: false },
            { path: "ab", pattern: "**b", expected: true },
            { path: "b", pattern: "**b", expected: true },
            { path: "a/b", pattern: "**b", expected: false },
            { path: "x", pattern: "x{**,}", expected: true },
            { path: "x/", pattern: "x{**,}", expected: false },
            { path: "x/y", pattern: "x{**,}", expected: false },
            { path: "a/b", pattern: "{***,a}", expected: false },
            { path: "ab", pattern: "{***,a}", expected: true },
            { path: "{**}", pattern: "{**}", expected: true },
            { path: "a", pattern: "{**}", expected: false },
            { path: "{ab}", pattern: "{**}", expected: true },
            { path: "foo", pattern: "{**foo,bar}", expected: true },
            { path: "xfoo", pattern: "{**foo,bar}", expected: true },
            { path: "a/foo", pattern: "{**foo,bar}", expected: false },
            { path: "a", pattern: "*/**", expected: false },
            { path: "a/", pattern: "*/**", expected: true },
            { path: "a/b", pattern: "*/**", expected: true },
        ];
        expect(cases.length).toBeGreaterThanOrEqual(90);
        for (const item of cases) {
            const matched = matchesGlob(
                item.dot === undefined
                    ? { path: item.path, pattern: item.pattern }
                    : {
                          path: item.path,
                          pattern: item.pattern,
                          dot: item.dot,
                      },
            );
            expect(matched).toBe(item.expected);
        }
    });

    it("stays fast on nested braces and repeated stars", () => {
        const started = performance.now();
        matchesGlob({
            path: `${"ab".repeat(200)}c`,
            pattern: "{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}",
        });
        matchesGlob({
            path: `${"a".repeat(4000)}c`,
            pattern: "*a*a*a*b",
        });
        expect(performance.now() - started).toBeLessThan(1000);
    });

    it.each([
        { path: "x", pattern: "[".repeat(100_000), expected: false },
        {
            path: "[".repeat(100_000),
            pattern: "[".repeat(100_000),
            expected: true,
        },
        { path: "x", pattern: "{".repeat(100_000), expected: false },
        {
            path: "{".repeat(100_000),
            pattern: "{".repeat(100_000),
            expected: true,
        },
        { path: "x", pattern: "[!".repeat(50_000), expected: false },
        { path: "x", pattern: "[^".repeat(50_000), expected: false },
        { path: "x", pattern: "{,".repeat(50_000), expected: false },
        { path: "x", pattern: "[]".repeat(50_000), expected: false },
        {
            path: "\\".repeat(50_000),
            pattern: "\\".repeat(100_000),
            expected: true,
        },
        { path: "x", pattern: "*".repeat(100_000), expected: true },
    ])(
        "parses a long unclosed pattern in linear time (%#)",
        ({ path, pattern, expected }) => {
            const started = performance.now();
            expect(matchesGlob({ path, pattern })).toBe(expected);
            expect(performance.now() - started).toBeLessThan(2000);
        },
    );

    it("reads a short unclosed class or brace as text", () => {
        expect(matchesGlob({ path: "{,", pattern: "{," })).toBe(true);
        expect(matchesGlob({ path: "[]", pattern: "[]" })).toBe(true);
    });

    it("matches nothing when braces nest deeper than 64", () => {
        expect(
            matchesGlob({ path: "b", pattern: nestedBracePattern(64) }),
        ).toBe(true);
        expect(
            matchesGlob({ path: "b", pattern: nestedBracePattern(65) }),
        ).toBe(false);
        const started = performance.now();
        expect(
            matchesGlob({
                path: "x",
                pattern: "{a,b}".repeat(8_000),
            }),
        ).toBe(false);
        expect(performance.now() - started).toBeLessThan(2000);
    });
});

/** A `{a,b}` group nested `depth` times, such as `{a,{a,b}}` at depth 2. */
function nestedBracePattern(depth: number): string {
    let pattern = "{a,b}";
    for (let level = 1; level < depth; level += 1) {
        pattern = `{a,${pattern}}`;
    }

    return pattern;
}
