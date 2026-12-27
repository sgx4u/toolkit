import { describe, expect, it } from "vitest";
import { detectLineEnding, toLf, withLineEnding } from "./line-ending.util.js";

describe("line endings", () => {
    it("detects CRLF when the text has one, else LF", () => {
        expect(detectLineEnding("a\r\nb\n")).toBe("\r\n");
        expect(detectLineEnding("a\nb\n")).toBe("\n");
        expect(detectLineEnding("")).toBe("\n");
    });

    it("rewrites LF text with the other ending and back", () => {
        expect(withLineEnding("a\nb\n", "\r\n")).toBe("a\r\nb\r\n");
        expect(withLineEnding("a\nb\n", "\n")).toBe("a\nb\n");
        expect(toLf("a\r\nb\r\n")).toBe("a\nb\n");
    });
});
