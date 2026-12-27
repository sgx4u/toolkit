import { describe, expect, it } from "vitest";
import { replaceRange } from "./replace-range.js";

describe("replaceRange", () => {
    it("replaces a range", () => {
        expect(
            replaceRange({
                text: "abcd",
                start: 1,
                end: 3,
                replacement: "X",
            }),
        ).toBe("aXd");
        expect(
            replaceRange({
                text: "abcd",
                start: 3,
                end: 1,
                replacement: "X",
            }),
        ).toBe("abcd");
        expect(
            replaceRange({ text: "", start: 1, end: 3, replacement: "X" }),
        ).toBe("X");
        expect(
            replaceRange({
                text: "👨‍👩‍👧",
                start: 1,
                end: 3,
                replacement: "X",
            }),
        ).toBe("👨‍👩‍👧X");
        expect(
            replaceRange({
                text: "e\u0301",
                start: 1,
                end: 3,
                replacement: "X",
            }),
        ).toBe("e\u0301X");
        expect(
            replaceRange({
                text: "مرحبا",
                start: 1,
                end: 3,
                replacement: "X",
            }),
        ).toBe("مXبا");
        expect(
            replaceRange({ text: "你好", start: 1, end: 3, replacement: "X" }),
        ).toBe("你X");
        expect(
            replaceRange({
                text: "abcd",
                start: -2,
                end: -1,
                replacement: "X",
            }),
        ).toBe("abXd");
        expect(
            replaceRange({
                text: "😀ab",
                start: 0,
                end: 1,
                replacement: "X",
                unit: "codePoint",
            }),
        ).toBe("Xab");
        expect(
            replaceRange({
                text: "😀",
                start: 0,
                end: 1,
                replacement: "X",
                unit: "codeUnit",
            }),
        ).toBe("X\uDE00");
        expect(
            replaceRange({
                text: "a\r\nb",
                start: 1,
                end: 2,
                replacement: "X",
            }),
        ).toBe("aXb");
        expect(
            replaceRange({
                text: "\uD800a",
                start: 0,
                end: 1,
                replacement: "X",
            }),
        ).toBe("Xa");
    });

    it("clamps a fractional or NaN index", () => {
        expect(
            replaceRange({
                text: "abcd",
                start: 1.9,
                end: 3.1,
                replacement: "X",
            }),
        ).toBe("aXd");
        expect(
            replaceRange({
                text: "abcd",
                start: Number.NaN,
                end: 1,
                replacement: "X",
            }),
        ).toBe("Xbcd");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "abcd",
            start: 1,
            end: 3,
            replacement: "X",
        });
        expect(replaceRange(input)).toBe("aXd");
        expect(input).toEqual({
            text: "abcd",
            start: 1,
            end: 3,
            replacement: "X",
        });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(
            replaceRange({
                text,
                start: 10,
                end: 20,
                replacement: "X",
            }).length,
        ).toBe(99_991);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
