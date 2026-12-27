import { describe, expect, it } from "vitest";
import { insertString } from "./insert-string.js";

describe("insertString", () => {
    it("inserts and clamps", () => {
        expect(insertString({ text: "ac", index: 1, insertion: "b" })).toBe(
            "abc",
        );
        expect(insertString({ text: "a", index: 9, insertion: "b" })).toBe(
            "ab",
        );
        expect(insertString({ text: "", index: 1, insertion: "b" })).toBe("b");
        expect(insertString({ text: "👨‍👩‍👧", index: 1, insertion: "b" })).toBe(
            "👨‍👩‍👧b",
        );
        expect(
            insertString({ text: "e\u0301", index: 1, insertion: "b" }),
        ).toBe("e\u0301b");
        expect(insertString({ text: "مرحبا", index: 1, insertion: "b" })).toBe(
            "مbرحبا",
        );
        expect(insertString({ text: "你好", index: 1, insertion: "b" })).toBe(
            "你b好",
        );
        expect(insertString({ text: "abc", index: -100, insertion: "x" })).toBe(
            "xabc",
        );
        expect(insertString({ text: "abc", index: -1, insertion: "x" })).toBe(
            "abxc",
        );
        expect(
            insertString({
                text: "😀a",
                index: 1,
                insertion: "b",
                unit: "codePoint",
            }),
        ).toBe("😀ba");
        expect(
            insertString({
                text: "😀",
                index: 1,
                insertion: "b",
                unit: "codeUnit",
            }),
        ).toBe("\uD83Db\uDE00");
        expect(insertString({ text: "a\r\nb", index: 1, insertion: "x" })).toBe(
            "ax\r\nb",
        );
        expect(
            insertString({ text: "\uD800a", index: 1, insertion: "x" }),
        ).toBe("\uD800xa");
    });

    it("clamps a fractional or NaN index", () => {
        expect(insertString({ text: "ac", index: 1.8, insertion: "b" })).toBe(
            "abc",
        );
        expect(
            insertString({ text: "ac", index: Number.NaN, insertion: "b" }),
        ).toBe("bac");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "ac",
            index: 1,
            insertion: "b",
        });
        expect(insertString(input)).toBe("abc");
        expect(input).toEqual({ text: "ac", index: 1, insertion: "b" });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(
            insertString({ text, index: 50_000, insertion: "b" }).length,
        ).toBe(100_001);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
