import { describe, expect, it } from "vitest";
import { take } from "./take.js";

describe("take", () => {
    it("uses the count", () => {
        expect(take({ text: "hello", count: 2 })).toBe("he");
        expect(take({ text: "👨‍👩‍👧‍👦ab", count: 1 })).toBe("👨‍👩‍👧‍👦");
        expect(take({ text: "hello", count: 0 })).toBe("");
        expect(take({ text: "", count: 2 })).toBe("");
        expect(take({ text: "👨‍👩‍👧", count: 2 })).toBe("👨‍👩‍👧");
        expect(take({ text: "e\u0301", count: 2 })).toBe("e\u0301");
        expect(take({ text: "مرحبا", count: 2 })).toBe("مر");
        expect(take({ text: "你好", count: 2 })).toBe("你好");
        expect(take({ text: "a\r\nb", count: 2 })).toBe("a\r\n");
        expect(take({ text: "\uD800a", count: 1 })).toBe("\uD800");
        expect(take({ text: "😀a", count: 1, unit: "codePoint" })).toBe("😀");
        expect(take({ text: "😀", count: 1, unit: "codeUnit" })).toBe("\uD83D");
        expect(take({ text: "hello", count: 99 })).toBe("hello");
    });

    it("clamps a negative, fractional or NaN count", () => {
        expect(take({ text: "hello", count: -1 })).toBe("");
        expect(take({ text: "hello", count: 2.9 })).toBe("he");
        expect(take({ text: "hello", count: Number.NaN })).toBe("");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", count: 2 });
        expect(take(input)).toBe("he");
        expect(input).toEqual({ text: "hello", count: 2 });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(take({ text, count: 10 })).toBe("aaaaaaaaaa");
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
