import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { toRepoPath } from "./to-repo-path.js";

const root = path.join(tmpdir(), "codemap-repo");

describe("toRepoPath", () => {
    it.each([
        ["a relative path", "src/bookmarks/bookmarks.service.ts"],
        ["a backslash path", "src\\bookmarks\\bookmarks.service.ts"],
        [
            "a path with .. segments",
            "src/app/../bookmarks/./bookmarks.service.ts",
        ],
        [
            "an absolute path inside the root",
            path.join(root, "src", "bookmarks", "bookmarks.service.ts"),
        ],
        ["a mixed path", "src\\app/..\\bookmarks/bookmarks.service.ts"],
    ])("turns %s into the same repo-relative / path", (_label, filePath) => {
        expect(toRepoPath({ root, filePath })).toBe(
            "src/bookmarks/bookmarks.service.ts",
        );
    });

    it("returns . for the root itself", () => {
        expect(toRepoPath({ root, filePath: root })).toBe(".");
        expect(toRepoPath({ root, filePath: "src/.." })).toBe(".");
    });

    it.each([
        ["the parent folder", ".."],
        ["a sibling folder", "../other/file.ts"],
        ["a backslash path that leaves", "src\\..\\..\\file.ts"],
        [
            "an absolute path elsewhere",
            path.join(tmpdir(), "elsewhere", "file.ts"),
        ],
    ])("rejects %s outside the root", (_label, filePath) => {
        expect(toRepoPath({ root, filePath })).toBeUndefined();
    });

    it("keeps a folder whose name starts with two dots", () => {
        expect(toRepoPath({ root, filePath: "..shared/a.ts" })).toBe(
            "..shared/a.ts",
        );
    });
});
