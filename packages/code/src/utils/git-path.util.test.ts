import { describe, expect, it } from "vitest";
import { quoteGitPath, unquoteGitPath } from "./git-path.util.js";

describe("git paths", () => {
    // Each pair is what git 2.51 prints on the `diff --git` line.
    it.each([
        ["src/a b.ts", "src/a b.ts"],
        ["é.ts", '"\\303\\251.ts"'],
        ["日😀", '"\\346\\227\\245\\360\\237\\230\\200"'],
        ["\uFEFFa", '"\\357\\273\\277a"'],
        ['quo"te', '"quo\\"te"'],
        ["back\\slash", '"back\\\\slash"'],
        ["\u0007\b\t\n\v\f\r", '"\\a\\b\\t\\n\\v\\f\\r"'],
        ["\u0001\u007F", '"\\001\\177"'],
    ])("writes %j as %s and reads it back", (path, written) => {
        expect(quoteGitPath(path)).toBe(written);
        expect(unquoteGitPath(written)).toBe(path);
    });

    it("reads bytes that are not UTF-8 as the replacement character", () => {
        expect(unquoteGitPath('"a\\377b"')).toBe("a\uFFFDb");
    });
});
