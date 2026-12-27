import { describe, expect, it } from "vitest";
import { dropLast } from "./drop-last.js";

describe("dropLast", () => {
    it("uses the count", () => {
        expect(dropLast({ text: "hello", count: 2 })).toBe("hel");
        expect(dropLast({ text: "hello", count: 0 })).toBe("hello");
        expect(dropLast({ text: "", count: 2 })).toBe("");
        expect(dropLast({ text: "👨‍👩‍👧", count: 2 })).toBe("");
        expect(dropLast({ text: "e\u0301", count: 2 })).toBe("");
        expect(dropLast({ text: "مرحبا", count: 2 })).toBe("مرح");
        expect(dropLast({ text: "你好", count: 2 })).toBe("");
        expect(dropLast({ text: "a\r\nb", count: 2 })).toBe("a");
        expect(dropLast({ text: "a\uD800", count: 1 })).toBe("a");
        expect(dropLast({ text: "a😀", count: 1, unit: "codePoint" })).toBe(
            "a",
        );
        expect(dropLast({ text: "a😀", count: 1, unit: "codeUnit" })).toBe(
            "a\uD83D",
        );
        expect(dropLast({ text: "hello", count: 99 })).toBe("");
    });

    it("clamps a negative, fractional or NaN count", () => {
        expect(dropLast({ text: "hello", count: -1 })).toBe("hello");
        expect(dropLast({ text: "hello", count: 2.9 })).toBe("hel");
        expect(dropLast({ text: "hello", count: Number.NaN })).toBe("hello");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", count: 2 });
        expect(dropLast(input)).toBe("hel");
        expect(input).toEqual({ text: "hello", count: 2 });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(dropLast({ text, count: 99_997 })).toBe("aaa");
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
