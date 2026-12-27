import { describe, expect, it } from "vitest";
import { isSafeRelativePath } from "./is-safe-relative-path.js";

describe("isSafeRelativePath", () => {
    it("matches every documented example", () => {
        expect(isSafeRelativePath("docs/readme.md")).toBe(true);
        expect(isSafeRelativePath("docs\\readme.md")).toBe(true);
        expect(isSafeRelativePath("docs/")).toBe(true);
        expect(isSafeRelativePath("../secret")).toBe(false);
        expect(isSafeRelativePath("a//b")).toBe(false);
        expect(isSafeRelativePath("%2e%2e/secret")).toBe(false);
    });

    it("accepts a relative path that stays inside the folder", () => {
        expect(isSafeRelativePath("file.txt")).toBe(true);
        expect(isSafeRelativePath("./docs/readme.md")).toBe(true);
        expect(isSafeRelativePath("docs/./readme.md")).toBe(true);
        expect(isSafeRelativePath("docs\\readme.md\\")).toBe(true);
        expect(isSafeRelativePath(".")).toBe(true);
    });

    it("rejects escapes, drives, UNC paths and empty segments", () => {
        expect(isSafeRelativePath("")).toBe(false);
        expect(isSafeRelativePath("/docs")).toBe(false);
        expect(isSafeRelativePath("\\docs")).toBe(false);
        expect(isSafeRelativePath("C:")).toBe(false);
        expect(isSafeRelativePath("C:docs")).toBe(false);
        expect(isSafeRelativePath("c:/docs")).toBe(false);
        expect(isSafeRelativePath("\\\\server\\share")).toBe(false);
        expect(isSafeRelativePath("//server/share")).toBe(false);
        expect(isSafeRelativePath("\\\\?\\C:\\docs")).toBe(false);
        expect(isSafeRelativePath("docs/../secret")).toBe(false);
        expect(isSafeRelativePath("docs/..")).toBe(false);
        expect(isSafeRelativePath("docs//readme.md")).toBe(false);
        expect(isSafeRelativePath("docs/")).toBe(true);
        expect(isSafeRelativePath("docs//")).toBe(false);
        expect(isSafeRelativePath("%2e")).toBe(false);
        expect(isSafeRelativePath("%2E")).toBe(false);
        expect(isSafeRelativePath("foo%2fbar")).toBe(false);
        expect(isSafeRelativePath("foo%5cbar")).toBe(false);
        expect(isSafeRelativePath("foo%5Cbar")).toBe(false);
        expect(isSafeRelativePath("%")).toBe(true);
        expect(isSafeRelativePath("a")).toBe(true);
        expect(isSafeRelativePath("1:")).toBe(false);
        expect(isSafeRelativePath("%252e%252e/secret")).toBe(false);
        expect(isSafeRelativePath("CON")).toBe(false);
        expect(isSafeRelativePath("docs/a:b")).toBe(false);
    });

    it("decodes nested escapes that only appear after decoding", () => {
        expect(isSafeRelativePath("%25252e")).toBe(false);
        expect(isSafeRelativePath("%%32%65")).toBe(false);
        expect(isSafeRelativePath("%%35c")).toBe(false);
        expect(isSafeRelativePath("%2541%25")).toBe(true);
    });

    it("finishes a long chain of nested escapes quickly", () => {
        const start = performance.now();
        expect(isSafeRelativePath(`%${"25".repeat(50_000)}`)).toBe(false);
        expect(performance.now() - start).toBeLessThan(2000);
    });

    it("agrees with a slow segment walk on short paths", () => {
        const samples = [
            "a",
            "a/b",
            "a\\b",
            "a/",
            "./a",
            "../a",
            "/a",
            "a//b",
            "C:a",
            "%2e/a",
            "a/.",
            "a/..",
            "",
        ];
        for (const sample of samples) {
            expect(isSafeRelativePath(sample)).toBe(
                slowSafeRelativePath(sample),
            );
        }
    });
});

/** A slower restatement of the path rules, used only as a comparison. */
function slowSafeRelativePath(text: string): boolean {
    if (text.length === 0) return false;
    if (text.startsWith("/") || text.startsWith("\\")) return false;
    if (/^[A-Za-z]:/.test(text)) return false;
    if (/%(?:2e|2f|5c)/i.test(text) || /%25(?:2e|2f|5c)/i.test(text)) {
        return false;
    }
    if (/%252e/i.test(text)) return false;

    const trimmed =
        text.endsWith("/") || text.endsWith("\\") ? text.slice(0, -1) : text;
    if (trimmed.length === 0) return false;

    const segments = trimmed.split(/[/\\]/);
    for (const segment of segments) {
        if (segment === "") return false;
        if (segment === "..") return false;
        if (segment === ".") continue;
        if (
            segment.includes("/") ||
            segment.includes("\\") ||
            segment === "CON"
        ) {
            return false;
        }
    }

    return true;
}
