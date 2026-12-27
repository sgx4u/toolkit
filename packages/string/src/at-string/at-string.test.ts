import { describe, expect, it } from "vitest";
import { atString } from "./at-string.js";

describe("atString", () => {
    it("returns one unit and counts a negative index from the end", () => {
        expect(atString({ text: "hi", index: 0 })).toBe("h");
        expect(atString({ text: "hi", index: -1 })).toBe("i");
        expect(atString({ text: "hi", index: 5 })).toBeUndefined();
        expect(atString({ text: "hi", index: -5 })).toBeUndefined();
        expect(atString({ text: "👨‍👩‍👧‍👦", index: 0 })).toBe("👨‍👩‍👧‍👦");
        expect(atString({ text: "", index: 0 })).toBeUndefined();
        expect(atString({ text: "e\u0301", index: 0 })).toBe("e\u0301");
        expect(atString({ text: "مرحبا", index: 0 })).toBe("م");
        expect(atString({ text: "你好", index: 0 })).toBe("你");
        expect(atString({ text: "a\r\nb", index: 1 })).toBe("\r\n");
        expect(atString({ text: "\uD800a", index: 0 })).toBe("\uD800");
        expect(atString({ text: "😀a", index: 0, unit: "codePoint" })).toBe(
            "😀",
        );
        expect(atString({ text: "😀", index: 0, unit: "codeUnit" })).toBe(
            "\uD83D",
        );
    });

    it("clamps a fractional or NaN index", () => {
        expect(atString({ text: "hello", index: 2.9 })).toBe("l");
        expect(atString({ text: "hello", index: Number.NaN })).toBe("h");
        expect(atString({ text: "hello", index: -1.2 })).toBe("o");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hi", index: 1 });
        expect(atString(input)).toBe("i");
        expect(input).toEqual({ text: "hi", index: 1 });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(atString({ text, index: 99_999 })).toBe("a");
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
