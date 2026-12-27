import path from "node:path";
import { describe, expect, it } from "vitest";
import { toFactsFilePath } from "./to-facts-file-path.js";

const factsDirectory = path.resolve("/repo/docs/graph/facts");

describe("toFactsFilePath", () => {
    it("mirrors the source path under the facts folder with .json added", () => {
        expect(
            toFactsFilePath({
                factsDirectory,
                file: "src/app/bookmarks/[id]/page.tsx",
            }),
        ).toBe(
            path.join(
                factsDirectory,
                "src",
                "app",
                "bookmarks",
                "[id]",
                "page.tsx.json",
            ),
        );
    });

    it("allows a folder whose name only starts with dots", () => {
        expect(toFactsFilePath({ factsDirectory, file: "..shared/a.ts" })).toBe(
            path.join(factsDirectory, "..shared", "a.ts.json"),
        );
    });

    it.each([
        "../outside.ts",
        "src/../../outside.ts",
        "./src/a.ts",
        "/etc/passwd",
        "C:/Windows/a.ts",
        "src\\a.ts",
        "src//a.ts",
        "",
    ])("refuses %j, so nothing is written outside the facts folder", (file) => {
        expect(() => toFactsFilePath({ factsDirectory, file })).toThrow(
            "it is not a repository-relative path",
        );
    });
});
