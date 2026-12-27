import { describe, expect, it, vi } from "vitest";
import { isGitIgnored } from "./is-git-ignored.js";

// Each row agrees with `git check-ignore` 2.51.
const cases: [rules: string, ignored: string[], kept: string[]][] = [
    ["*.log", ["a.log", "src/deep/a.log", ".log"], ["a.logs", "log"]],
    ["*.log\n!keep.log", ["a.log"], ["keep.log", "src/keep.log"]],
    ["!keep.log\n*.log", ["keep.log"], []],
    ["build/", ["build/", "src/build/", "build/a"], ["build", "src/build"]],
    ["/build", ["build", "build/a"], ["src/build"]],
    ["doc/*.txt", ["doc/a.txt"], ["doc/x/a.txt", "x/doc/a.txt"]],
    ["doc/**/*.txt", ["doc/a.txt", "doc/x/y/a.txt"], ["x/doc/a.txt"]],
    ["**/bar", ["bar", "foo/x/bar"], ["foobar"]],
    ["foo/**", ["foo/a", "foo/a/b"], ["foo", "foo/", "x/foo/a"]],
    ["a/**/c", ["a/c", "a/b/x/c"], ["ac", "x/a/c"]],
    ["**", ["a", "a/b"], []],
    ["a/**b", ["a/b", "a/xb"], ["a/x/b"]],
    ["x[^a]", ["xb", "x^"], ["xa"]],
    ["x[!a]", ["x!", "xb"], ["xa"]],
    ["x[a-]", ["xa", "x-"], ["xb"]],
    ["x[-a]", ["xa", "x-"], ["xb"]],
    ["a**b", ["ab", "axxb", "x/axb"], ["a/b"]],
    ["dist/\n!dist/keep.js", ["dist/keep.js"], []],
    ["dist/*\n!dist/keep.js", ["dist/a.js"], ["dist/keep.js"]],
    ["*\n!*/\n!*.ts", ["a.js", "src/a.js"], ["a.ts", "src/a.ts"]],
    ["# a.txt\n\n\\#b\n\\!c", ["#b", "!c"], ["a.txt", "# a.txt"]],
    ["sp\\ \nend   ", ["sp ", "end"], ["sp", "end "]],
    ["br[0-9]", ["br1"], ["br", "bra", "br10"]],
    ["br[!0-9]", ["bra"], ["br1"]],
    ["br[]-]", ["br]", "br-"], ["bra"]],
    ["br[a-\\c]", ["bra", "brb", "brc"], ["br\\", "br-"]],
    ["a\\/b", ["a/b"], ["a", "x/a/b"]],
    ["br[a\\-c]", ["bra", "br-", "brc"], ["brb"]],
    ["[[:digit:][:upper:]]x", ["1x", "Ax"], ["ax"]],
    ["br\\[1\\]", ["br[1]"], ["br1"]],
    ["q?", ["qx"], ["q", "qxx"]],
    ["{a,b}", ["{a,b}"], ["a", "b"]],
    ["a[", [], ["a[", "a"]],
    ["[[:nope:]]", [], ["n", "[[:nope:]]"]],
    ["[[:Alpha:]]", [], ["a]", "a"]],
    ["[[:alphabet:]]", [], ["a]", "a"]],
    ["[[:constructor:]]", [], ["c]", "c"]],
    ["[[:]x", [":x", "[x"], ["ax"]],
    ["[[:a]x", [":x", "ax"], ["bx"]],
    ["end\\", [], ["end", "end\\"]],
    ["/\n!\n\n", [], ["a"]],
    ["\uFEFFa\r\nb\r\n", ["a", "b"], ["c"]],
];

describe("isGitIgnored", () => {
    it.each(cases)("reads %j as git does", (rules, ignored, kept) => {
        for (const path of ignored) {
            expect([path, isGitIgnored({ path, rules })]).toEqual([path, true]);
        }
        for (const path of kept) {
            expect([path, isGitIgnored({ path, rules })]).toEqual([
                path,
                false,
            ]);
        }
    });

    it("takes the rules as a list of lines", () => {
        const rules = Object.freeze(["node_modules/", "*.log", "!keep.log"]);
        expect(isGitIgnored({ path: "node_modules/p/a.js", rules })).toBe(true);
        expect(isGitIgnored({ path: "keep.log", rules })).toBe(false);
    });

    it("reads a list again after it changes", () => {
        const rules = ["a"];
        expect(isGitIgnored({ path: "b", rules })).toBe(false);
        rules.push("b");
        expect(isGitIgnored({ path: "b", rules })).toBe(true);
    });

    it("matches letters in either case when asked", () => {
        const rules = "Build/\n*.LOG\n[A-C]1\nx[[:upper:]]";
        for (const path of ["build/a", "a.log", "b1", "xy"]) {
            expect(isGitIgnored({ path, rules })).toBe(false);
            expect(isGitIgnored({ path, rules, ignoreCase: true })).toBe(true);
        }
    });

    // git 2.51 with `core.ignorecase` matches none of the two letters here.
    it.each([
        ["q[A]", true],
        ["q[!A]", false],
        ["q\\A*", true],
    ])("folds the uppercase letter of %j, unlike git", (rules, expected) => {
        for (const path of ["qa", "qA"]) {
            expect(isGitIgnored({ path, rules, ignoreCase: true })).toBe(
                expected,
            );
        }
    });

    it("folds only the letters A to Z when the case is ignored", () => {
        const ignores = (path: string, rules: string) =>
            isGitIgnored({ path, rules, ignoreCase: true });

        expect(ignores("README", "readme")).toBe(true);
        expect(ignores("É", "é")).toBe(false);
        expect(ignores("É", "[é]")).toBe(false);
        expect(ignores("\u212A", "k")).toBe(false);
    });

    it("keeps the parsed rules of a text that is used again", () => {
        const test = (rules: string) => isGitIgnored({ path: "a", rules });
        for (let index = 0; index < 32; index += 1) test(`kept${index}`);
        test("kept0");
        test("one more");
        const split = vi.spyOn(String.prototype, "split");
        test("kept0");

        // Splitting at line ends is how a text is parsed.
        expect(split).not.toHaveBeenCalledWith("\n");
        split.mockRestore();
    });

    it("counts a character outside ASCII as one", () => {
        expect(isGitIgnored({ path: "é", rules: "?" })).toBe(true);
        expect(isGitIgnored({ path: "😀", rules: "[😀]" })).toBe(true);
    });

    it("ignores a part that is a dot and takes an empty path as kept", () => {
        expect(isGitIgnored({ path: "./src/a.log", rules: "/src/*.log" })).toBe(
            true,
        );
        expect(isGitIgnored({ path: "src/./a.log", rules: "/src/*.log" })).toBe(
            true,
        );
        expect(isGitIgnored({ path: "", rules: "*" })).toBe(false);
    });

    it("answers the same after many other rule texts", () => {
        expect(isGitIgnored({ path: "a0", rules: "a0" })).toBe(true);
        for (let index = 1; index < 100; index += 1) {
            expect(
                isGitIgnored({ path: `a${index}`, rules: `a${index}` }),
            ).toBe(true);
        }
        expect(isGitIgnored({ path: "a0", rules: "a0" })).toBe(true);
    });

    it("tests thousands of paths against one text quickly", () => {
        const rules = Array.from(
            { length: 200 },
            (_, index) => `folder-${index}/**/*.tmp`,
        ).join("\n");
        const started = performance.now();
        for (let index = 0; index < 5000; index += 1) {
            isGitIgnored({ path: `src/a/b/c/file-${index}.ts`, rules });
        }
        expect(performance.now() - started).toBeLessThan(2000);
    });
});
