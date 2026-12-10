import path from "node:path";
import { describe, expect, it } from "vitest";
import {
    fromNotesRelativePath,
    toNotesFilePath,
    toNotesRelativePath,
} from "./to-notes-file-path.js";

describe("toNotesRelativePath", () => {
    it("places file, folder and project notes", () => {
        expect(toNotesRelativePath({ kind: "file", file: "src/a.ts" })).toBe(
            "src/a.ts.yml",
        );
        expect(
            toNotesRelativePath({ kind: "folder", folder: "src/bookmarks" }),
        ).toBe("_folders/src/bookmarks.yml");
        expect(toNotesRelativePath({ kind: "project" })).toBe("_project.yml");
    });

    it("refuses a path that could leave the notes folder", () => {
        expect(() =>
            toNotesRelativePath({ kind: "file", file: "../a.ts" }),
        ).toThrow('Refusing to write notes for "../a.ts"');
        expect(() =>
            toNotesRelativePath({ kind: "folder", folder: "/etc" }),
        ).toThrow("not a repository-relative path");
    });

    it("joins the relative path to the notes folder", () => {
        expect(
            toNotesFilePath({
                notesDirectory: path.join("/repo", "notes"),
                target: { kind: "file", file: "src/a.ts" },
            }),
        ).toBe(path.join("/repo", "notes", "src", "a.ts.yml"));
    });
});

describe("fromNotesRelativePath", () => {
    it("reverses toNotesRelativePath", () => {
        for (const target of [
            { kind: "file", file: "src/app/(shop)/page.tsx" },
            { kind: "folder", folder: "src" },
            { kind: "project" },
        ] as const) {
            expect(fromNotesRelativePath(toNotesRelativePath(target))).toEqual(
                target,
            );
        }
    });

    it("gives undefined for a file that is not a notes file", () => {
        for (const relativePath of [
            "README.md",
            "src/a.ts",
            "../a.ts.yml",
            "a\\b.yml",
        ]) {
            expect(fromNotesRelativePath(relativePath)).toBeUndefined();
        }
    });
});
