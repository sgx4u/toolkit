import { describe, expect, it } from "vitest";
import { drop } from "./drop.js";

describe("drop", () => {
    it("uses the count", () => {
        expect(drop({ text: "hello", count: 2 })).toBe("llo");
        expect(drop({ text: "hello", count: 0 })).toBe("hello");
        expect(drop({ text: "", count: 2 })).toBe("");
        expect(drop({ text: "👨‍👩‍👧", count: 2 })).toBe("");
        expect(drop({ text: "e\u0301", count: 2 })).toBe("");
        expect(drop({ text: "مرحبا", count: 2 })).toBe("حبا");
        expect(drop({ text: "你好", count: 2 })).toBe("");
        expect(drop({ text: "a\r\nb", count: 2 })).toBe("b");
        expect(drop({ text: "\uD800a", count: 1 })).toBe("a");
        expect(drop({ text: "😀a", count: 1, unit: "codePoint" })).toBe("a");
        expect(drop({ text: "😀a", count: 1, unit: "codeUnit" })).toBe(
            "\uDE00a",
        );
        expect(drop({ text: "hello", count: 99 })).toBe("");
    });

    it("clamps a negative, fractional or NaN count", () => {
        expect(drop({ text: "hello", count: -1 })).toBe("hello");
        expect(drop({ text: "hello", count: 2.9 })).toBe("llo");
        expect(drop({ text: "hello", count: Number.NaN })).toBe("hello");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", count: 2 });
        expect(drop(input)).toBe("llo");
        expect(input).toEqual({ text: "hello", count: 2 });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(drop({ text, count: 99_997 })).toBe("aaa");
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
