import { describe, expect, it } from "vitest";
import { maskString } from "./mask-string.js";

describe("maskString", () => {
    it("masks the middle", () => {
        expect(
            maskString({
                text: "secret",
                unmaskedStartLength: 1,
                unmaskedEndLength: 1,
            }),
        ).toBe("s****t");
        expect(
            maskString({
                text: "ab",
                unmaskedStartLength: 1,
                unmaskedEndLength: 1,
            }),
        ).toBe("**");
        expect(maskString("")).toBe("");
        expect(maskString("ab")).toBe("**");
        expect(
            maskString({
                text: "",
                unmaskedStartLength: 1,
                unmaskedEndLength: 1,
            }),
        ).toBe("");
        expect(
            maskString({
                text: "👨‍👩‍👧",
                unmaskedStartLength: 1,
                unmaskedEndLength: 1,
            }),
        ).toBe("*");
        expect(
            maskString({
                text: "e\u0301",
                unmaskedStartLength: 1,
                unmaskedEndLength: 1,
            }),
        ).toBe("*");
        expect(
            maskString({
                text: "مرحبا",
                unmaskedStartLength: 1,
                unmaskedEndLength: 1,
            }),
        ).toBe("م***ا");
        expect(
            maskString({
                text: "你好",
                unmaskedStartLength: 1,
                unmaskedEndLength: 1,
            }),
        ).toBe("**");
        expect(
            maskString({
                text: "secret",
                maskCharacter: "#",
                unmaskedStartLength: 1,
            }),
        ).toBe("s#####");
        expect(
            maskString({
                text: "secret",
                maskCharacter: "",
                unmaskedStartLength: 1,
            }),
        ).toBe("s*****");
        expect(
            maskString({
                text: "😀ab",
                unit: "codePoint",
                unmaskedStartLength: 1,
            }),
        ).toBe("😀**");
        expect(
            maskString({
                text: "😀",
                unit: "codeUnit",
            }),
        ).toBe("**");
        expect(maskString({ text: "a\r\nb" })).toBe("***");
        expect(maskString({ text: "\uD800a" })).toBe("**");
    });

    it("clamps a negative, fractional or NaN length", () => {
        expect(
            maskString({
                text: "secret",
                unmaskedStartLength: -1,
                unmaskedEndLength: 1.9,
            }),
        ).toBe("*****t");
        expect(
            maskString({
                text: "secret",
                unmaskedStartLength: Number.NaN,
            }),
        ).toBe("******");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "secret",
            unmaskedStartLength: 1,
            unmaskedEndLength: 1,
        });
        expect(maskString(input)).toBe("s****t");
        expect(input).toEqual({
            text: "secret",
            unmaskedStartLength: 1,
            unmaskedEndLength: 1,
        });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(maskString(text).length).toBe(100_000);
        expect(maskString("a".repeat(1_000_010)).length).toBe(1_000_010);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("masks a short value whole", () => {
        expect(maskString({ text: "1234", unmaskedEndLength: 4 })).toBe("****");
    });
});
