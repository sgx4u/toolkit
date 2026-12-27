import { describe, expect, it } from "vitest";
import { splitLinesKeepingBreaks, trimTextLine } from "./lines.util.js";

describe("splitLinesKeepingBreaks", () => {
    it("keeps each break and gives the text back when joined", () => {
        const text = "a\n\nb\r\nc\rd";
        const lines = splitLinesKeepingBreaks(text);

        expect(lines).toEqual(["a\n", "\n", "b\r\n", "c\r", "d"]);
        expect(lines.join("")).toBe(text);
    });

    it("adds no line after a last break and has none for empty text", () => {
        expect(splitLinesKeepingBreaks("a\n")).toEqual(["a\n"]);
        expect(splitLinesKeepingBreaks("")).toEqual([]);
    });
});

describe("trimTextLine", () => {
    it("trims a line and keeps a backslash from becoming a hard break", () => {
        expect(trimTextLine("  a  ")).toBe("a");
        expect(trimTextLine("a\\ ")).toBe("a\\\\");
        expect(trimTextLine("a\\\\ ")).toBe("a\\\\");
        expect(trimTextLine("a\\")).toBe("a\\");
    });
});
