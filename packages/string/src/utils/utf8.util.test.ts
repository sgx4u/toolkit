import { describe, expect, it } from "vitest";
import { countUtf8Bytes, fitUtf8Graphemes } from "./utf8.util.js";

describe("utf8", () => {
    it("counts bytes and fits graphemes", () => {
        expect(countUtf8Bytes("")).toBe(0);
        expect(countUtf8Bytes("é")).toBe(2);
        expect(countUtf8Bytes("\uD800")).toBe(3);
        expect(fitUtf8Graphemes("éé", 3)).toBe("é");
        expect(fitUtf8Graphemes("é", 0)).toBe("");
        expect(fitUtf8Graphemes("e\u0301", 2)).toBe("");
        expect(fitUtf8Graphemes("ab", 10)).toBe("ab");
    });
});
