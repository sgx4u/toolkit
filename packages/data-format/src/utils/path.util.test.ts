import { describe, expect, it } from "vitest";
import { findFileFolderPath, isSafePath } from "./path.util.js";

describe("isSafePath", () => {
    it.each(["a.txt", "a/b/c.txt", ".env", "..a/b..", "a b/résumé.pdf"])(
        "allows %j",
        (path) => {
            expect(isSafePath(path)).toBe(true);
        },
    );

    it.each([
        "",
        "/etc/passwd",
        "../a",
        "a/../../b",
        "a/..",
        "./a",
        "a//b",
        "a/",
        "a\\b",
        "..\\a",
        "C:/a",
        "c:a",
        "a\0b",
        "a\uD800.txt",
        "a\uDC00",
    ])("refuses %j", (path) => {
        expect(isSafePath(path)).toBe(false);
    });
});

describe("findFileFolderPath", () => {
    it.each([
        [["a", "a/b"], "a"],
        [["a/b/c", "x", "a/b"], "a/b"],
        [["a/", "a"], "a"],
        [["a/b/", "a"], "a"],
        [["a", "a b", "a.txt", "a/b"], "a"],
    ])("finds the file that %j also use as a folder", (paths, path) => {
        expect(findFileFolderPath(paths)).toBe(path);
    });

    it("finds nothing in files under folders", () => {
        expect(
            findFileFolderPath(["a/", "a/b", "a/c/", "a.txt", "A", "ab"]),
        ).toBeUndefined();
    });
});
