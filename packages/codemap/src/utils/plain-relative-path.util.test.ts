import { describe, expect, it } from "vitest";
import { isPlainRelativePath } from "./plain-relative-path.util.js";

describe("isPlainRelativePath", () => {
    it("accepts repository-relative paths with /, dots inside names included", () => {
        for (const relativePath of [
            "a.ts",
            "src/a.ts",
            "..shared/a.ts",
            "src/.hidden",
        ]) {
            expect(isPlainRelativePath(relativePath)).toBe(true);
        }
    });

    it("rejects absolute, drive, backslash, empty, . and .. paths", () => {
        for (const relativePath of [
            "",
            "/a.ts",
            "C:/a.ts",
            "src\\a.ts",
            "src//a.ts",
            "./a.ts",
            "src/../a.ts",
            "..",
        ]) {
            expect(isPlainRelativePath(relativePath)).toBe(false);
        }
    });
});
