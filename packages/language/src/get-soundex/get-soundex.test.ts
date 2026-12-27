import { describe, expect, it } from "vitest";
import { getSoundex } from "./get-soundex.js";

describe("getSoundex", () => {
    it("encodes the classic examples", () => {
        expect(getSoundex("Robert")).toBe("R163");
        expect(getSoundex("Rupert")).toBe("R163");
        expect(getSoundex("Ashcraft")).toBe("A261");
        expect(getSoundex("123")).toBeUndefined();
    });

    it("handles empty text, emoji, combining marks and other scripts", () => {
        expect(getSoundex("")).toBeUndefined();
        expect(getSoundex("👨‍👩‍👧")).toBeUndefined();
        expect(getSoundex("e\u0301")).toBe("E000");
        expect(getSoundex("مرحبا")).toBeUndefined();
        expect(getSoundex("你好")).toBeUndefined();
        expect(getSoundex("a\r\nb")).toBe("A100");
        expect(getSoundex("\uD800R")).toBe("R000");
    });

    it.each([
        { text: "Robert", expected: "R163" },
        { text: "Rupert", expected: "R163" },
        { text: "Ashcraft", expected: "A261" },
        { text: "Smith", expected: "S530" },
        { text: "Schmidt", expected: "S530" },
        { text: "Knight", expected: "K523" },
        { text: "Aerial", expected: "A640" },
        { text: "Why", expected: "W000" },
        { text: "Tchaikovsky", expected: "T221" },
        { text: "Accent", expected: "A253" },
        { text: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", expected: "A123" },
        { text: "Éric", expected: "E620" },
    ])("encodes $text as $expected", ({ text, expected }) => {
        expect(getSoundex(text)).toBe(expected);
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = `${"a".repeat(50_000)}${"!".repeat(50_000)}`;
        const started = Date.now();
        expect(getSoundex(text)).toBe("A000");
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
