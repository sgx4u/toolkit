import { describe, expect, it } from "vitest";
import { matchesGlob } from "./matches-glob.js";

/**
 * Pattern, paths that match and paths that do not. Most results are the ones
 * picomatch 4 gives, and number ranges with padding or steps follow bash and
 * micromatch. Some are choices of `matchesGlob` that picomatch does not
 * share, such as `./`, dot names, `@(a/b)` and `.` under `[[:punct:]]`.
 */
const cases: [string, string[], string[]][] = [
    ["f{1..5}.ts", ["f1.ts", "f3.ts", "f5.ts"], ["f6.ts", "f{1..5}.ts"]],
    ["f{5..1}", ["f3"], ["f0"]],
    ["f{01..12}", ["f01", "f09", "f12"], ["f1", "f13"]],
    ["v{1..10..3}", ["v1", "v4", "v10"], ["v2", "v13"]],
    ["v{1..3..0}", ["v1", "v2", "v3"], ["v4"]],
    ["{-2..0}", ["-2", "-1", "0"], ["1", "2"]],
    ["{-05..5..5}", ["-05", "000", "005"], ["0", "5"]],
    ["{a,{1..2}}", ["a", "1", "2"], ["3"]],
    ["{1..}", ["{1..}"], ["1"]],
    ["*.@(ts|tsx)", ["a.ts", "a.tsx"], ["a.js", "a.@(ts|tsx)", ".a.ts"]],
    ["*.@(js|jsx|ts|tsx)", ["a.jsx"], ["a.md"]],
    ["!(b).ts", ["a.ts", "c.ts"], ["b.ts", "a.js", ".a.ts"]],
    ["!(*.d).ts", ["a.ts", "a.test.ts"], ["a.d.ts"]],
    ["!(*.test).ts", ["a.ts"], ["a.test.ts"]],
    ["*.!(js)", ["a.ts"], ["a.js"]],
    ["a!(b)", ["a", "ac", "abc"], ["ab"]],
    ["+([a-z]).ts", ["ab.ts"], ["a1.ts", ".ts"]],
    ["?(x)a", ["a", "xa"], ["xxa"]],
    ["a?(b)c", ["ac", "abc"], ["abbc"]],
    ["*(ab)", ["ab", "abab"], ["aba"]],
    ["+(ab)", ["abab"], ["a"]],
    ["+(a|b)c", ["ac", "bac"], ["c", "xc"]],
    ["+(a|aa)", ["a", "aaa"], ["b", "aab"]],
    ["+([a-z]|-).ts", ["my-file.ts"], ["my_file.ts"]],
    ["+([a-z-]).ts", ["my-file.ts"], ["my_file.ts"]],
    ["+(@(jpg|png))", ["jpg", "jpgpng"], ["gif"]],
    ["*(*.)js", ["js", "a.b.js"], ["a.ts"]],
    ["+(x|)", ["x", "xx"], ["y"]],
    ["**/[.a]b/**", ["ab/.b/x"], ["ab/.c/x"]],
    ["**/[._]svn/**", ["_svn/.svn/entries"], ["_svn/.git/entries"]],
    ["**/x/[.a]b/**", ["x/ab/x/.b/c"], ["x/.a/c"]],
    ["@(a|b)/*", ["a/x", "b/y"], ["c/y"]],
    ["src/!(node_modules)/**", ["src/a/b.ts"], ["src/node_modules/b.ts"]],
    ["**/!(*.min).js", ["a/b.js"], ["a/b.min.js"]],
    ["**/*.@(spec|test).[jt]s?(x)", ["x/y/a.spec.tsx"], ["a.tsx"]],
    [
        "**/__tests__/**/*.?([mc])[jt]s?(x)",
        ["__tests__/a.mjs", "p/__tests__/q/a.js"],
        ["p/q/a.js"],
    ],
    ["?(a).b", ["a.b", ".b"], ["aa.b"]],
    ["*(a).env", [".env", "a.env", "aa.env"], ["b.env"]],
    ["@(.env|x)", [".env", "x"], ["env"]],
    ["!(!(a))", ["a"], ["b"]],
    ["!(*.{test,spec}).ts", ["a.ts"], ["a.test.ts", "a.spec.ts"]],
    [
        "src/!({node_modules,dist})/**",
        ["src/a/b.js"],
        ["src/dist/a.js", "src/node_modules/a.js"],
    ],
    ["+({a,b})", ["a", "ab", "ba"], ["c", "{a,b}"]],
    ["*({a,b}c)", ["ac", "acbc"], ["ab"]],
    ["?(v{1..3})x", ["x", "v2x"], ["v4x"]],
    ["@(x{a,b{c,d}}|y)", ["xa", "xbc", "xbd", "y"], ["xb"]],
    ["@({a|b,c})", ["a", "b", "c"], ["a|b"]],
    ["{a,!(b)}", ["a", "c"], ["b"]],
    ["{!,x}(a)b", ["cb", "x(a)b"], ["ab"]],
    ["@({a/b,c})", ["@(a/b)", "c"], ["a/b"]],
    ["@(*.js|*.ts)", ["a.js", "a.ts"], ["a.md"]],
    ["f[[:digit:]].ts", ["f3.ts"], ["fa.ts", "f:.ts"]],
    ["[[:alpha:][:digit:]_]", ["a", "Z", "7", "_"], ["-"]],
    ["[![:upper:]]", ["a", "1"], ["Z", "/"]],
    ["[^[:space:]]", ["a"], [" "]],
    ["[[:punct:]]", ["!", ","], ["a", "/", "."]],
    ["[!a]", ["b", "!"], ["a", "/"]],
    ["[^a]", ["b", "^"], ["a", "/"]],
    ["[]a]", ["]", "a"], ["b", "[]a]"]],
    ["[--.]x", ["-x"], [".x"]],
    ["a[--.]x", ["a-x", "a.x"], ["a/x"]],
    ["{a[,]b,c}", ["a,b", "c"], ["a[", "a[,]b"]],
    ["{a\\,b,c}", ["a,b", "c"], ["a", "b"]],
    ["{a\\},b}", ["a}", "b"], ["a"]],
    ["@(a[)]|b)", ["a)", "b"], ["a"]],
    ["@(a[|]|b)", ["a|", "b"], ["a"]],
    ["@(a\\)|b)", ["a)", "b"], ["a"]],
    ["[\\]a\\-c]", ["]", "a", "-", "c"], ["b", "\\"]],
    ["@(a\\|b|c)", ["a|b", "c"], ["a", "b"]],
    ["[[:nothing:]]", [":]", "n]"], ["a"]],
    ["[z-a]", [], ["a", "m", "z"]],
    ["@(a", ["@(a"], ["a"]],
    ["@(a/b)", ["@(a/b)"], ["a/b"]],
    ["@(a\\/b)", ["@(a/b)"], ["a/b"]],
    ["a\\/b", ["a/b"], ["ab"]],
    ["./src/*.ts", ["src/a.ts", "./src/a.ts"], ["a.ts"]],
    ["src/*.ts", ["./src/a.ts"], ["./a.ts"]],
    ["{./a,b}", ["a", "./b"], ["./c"]],
    ["!**/*.test.ts", ["a.ts", "src/a.ts"], ["a.test.ts", "./s/a.test.ts"]],
    ["!./a", ["b"], ["a"]],
    ["!!a", ["a"], ["b"]],
    ["\\!a", ["!a"], ["a", "b"]],
    ["!!(a)", ["a"], ["b"]],
];

describe("matchesGlob syntax", () => {
    it.each(cases)("reads %j", (pattern, matching, other) => {
        for (const path of [...matching, ...other]) {
            const expected = matching.includes(path);
            expect(matchesGlob({ path, pattern }), path).toBe(expected);
        }
    });

    it.each([
        ["src/a.ts", ["src/**", "!**/*.test.ts"], true],
        ["src/a.test.ts", ["src/**", "!**/*.test.ts"], false],
        ["src/a.test.ts", ["!**/*.test.ts", "src/**"], true],
        ["src/a.test.ts", ["src/**", "!**/*.test.ts", "src/a.*"], true],
        ["docs/a.md", ["src/**", "!**/*.test.ts"], false],
        ["a.ts", ["!*.md", "!*.js"], true],
        ["a.js", ["!*.md", "!*.js"], false],
        [".env", ["!*.md"], true],
        ["!a", ["\\!a"], true],
        ["a", [], false],
        ["a", ["!b", "!a", "a"], true],
    ])("reads the list for %j: %j", (path, pattern, expected) => {
        expect(matchesGlob({ path, pattern })).toBe(expected);
    });

    it("applies dot and ignoreCase to groups", () => {
        expect(matchesGlob({ path: ".a", pattern: "!(b)" })).toBe(false);
        expect(matchesGlob({ path: ".a", pattern: "!(b)", dot: true })).toBe(
            true,
        );
        const options = { pattern: "*.@(JPG|PNG)", ignoreCase: true };
        expect(matchesGlob({ path: "a.png", ...options })).toBe(true);
    });

    it.each([
        "{1..300}",
        "{1..99999999999999999999}",
        "{1..1}".repeat(2000),
        "@({1..200}|{1..100})",
        `${"@(".repeat(65)}{a,b}${")".repeat(65)}`,
        "!(a)".repeat(33),
        `${"@(".repeat(65)}a${")".repeat(65)}`,
        "*(!(a))",
    ])("matches nothing past a limit (%#)", (pattern) => {
        expect(matchesGlob({ path: "1", pattern })).toBe(false);
        expect(matchesGlob({ path: "1", pattern: `!${pattern}` })).toBe(false);
        expect(matchesGlob({ path: "1", pattern: [`!${pattern}`, "1"] })).toBe(
            false,
        );
    });

    it.each([
        ["!(a)".repeat(32), "bbb".repeat(11)],
        [`${"@(".repeat(64)}a${")".repeat(64)}`, "a"],
        [`${"@(".repeat(64)}{a,b}${")".repeat(64)}`, "b"],
        ["@({1..200}|{1..56})", "200"],
        [
            `{1..30}/!(b)${"/@(a)".repeat(10)}/${"x".repeat(500)}`,
            `1/c${"/a".repeat(10)}/${"x".repeat(500)}`,
        ],
    ])("reads a pattern at a limit (%#)", (pattern, path) => {
        expect(matchesGlob({ path, pattern })).toBe(true);
    });
});
