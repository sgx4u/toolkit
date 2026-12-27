import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatOption, toRelativePath } from "./format-option.util.js";

describe("formatOption", () => {
    it("writes a plain value bare, another in quotes, and no value as nothing", () => {
        expect(formatOption("--docs", "my-docs/a.json")).toBe(
            " --docs my-docs/a.json",
        );
        expect(formatOption("--docs", "my docs")).toBe(' --docs "my docs"');
        expect(formatOption("--docs", undefined)).toBe("");
    });
});

describe("toRelativePath", () => {
    it("gives a path with /, and . for the folder itself", () => {
        const from = path.resolve("repo");
        expect(toRelativePath(from, path.join(from, "a", "b"))).toBe("a/b");
        expect(toRelativePath(from, from)).toBe(".");
    });
});
