import { describe, expect, it } from "vitest";
import { maskDigits, readMaskGrapheme } from "./mask.util.js";

describe("readMaskGrapheme", () => {
    it("reads the first grapheme", () => {
        expect(readMaskGrapheme(undefined)).toBe("*");
        expect(readMaskGrapheme("")).toBe("*");
        expect(readMaskGrapheme("#x")).toBe("#");
        expect(readMaskGrapheme("e\u0301x")).toBe("e\u0301");
    });
});

describe("maskDigits", () => {
    it("masks all but the last digits and keeps the rest", () => {
        expect(maskDigits({ text: "55-0147", unmaskedEndLength: 2 })).toBe(
            "**-**47",
        );
        expect(maskDigits({ text: "0147", maskCharacter: "#" })).toBe("####");
        expect(maskDigits("none")).toBeUndefined();
    });
});
