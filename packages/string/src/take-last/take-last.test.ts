import { describe, expect, it } from "vitest";
import { takeLast } from "./take-last.js";

describe("takeLast", () => {
    it("uses the count", () => {
        expect(takeLast({ text: "hello", count: 2 })).toBe("lo");
        expect(takeLast({ text: "hello", count: 0 })).toBe("");
        expect(takeLast({ text: "", count: 2 })).toBe("");
        expect(takeLast({ text: "👨‍👩‍👧", count: 2 })).toBe("👨‍👩‍👧");
        expect(takeLast({ text: "e\u0301", count: 2 })).toBe("e\u0301");
        expect(takeLast({ text: "مرحبا", count: 2 })).toBe("با");
        expect(takeLast({ text: "你好", count: 2 })).toBe("你好");
        expect(takeLast({ text: "a\r\nb", count: 2 })).toBe("\r\nb");
        expect(takeLast({ text: "a\uD800", count: 1 })).toBe("\uD800");
        expect(takeLast({ text: "a😀", count: 1, unit: "codePoint" })).toBe(
            "😀",
        );
        expect(takeLast({ text: "😀", count: 1, unit: "codeUnit" })).toBe(
            "\uDE00",
        );
        expect(takeLast({ text: "hello", count: 99 })).toBe("hello");
    });

    it("clamps a negative, fractional or NaN count", () => {
        expect(takeLast({ text: "hello", count: -1 })).toBe("");
        expect(takeLast({ text: "hello", count: 2.9 })).toBe("lo");
        expect(takeLast({ text: "hello", count: Number.NaN })).toBe("");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", count: 2 });
        expect(takeLast(input)).toBe("lo");
        expect(input).toEqual({ text: "hello", count: 2 });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(takeLast({ text, count: 3 })).toBe("aaa");
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
