import { describe, expect, it } from "vitest";
import { soundsAlike } from "./sounds-alike.js";

describe("soundsAlike", () => {
    it("matches Smith and Schmidt", () => {
        expect(soundsAlike({ first: "Smith", second: "Schmidt" })).toBe(true);
        expect(
            soundsAlike({
                first: "Robert",
                second: "Rupert",
                algorithm: "soundex",
            }),
        ).toBe(true);
        expect(soundsAlike({ first: "Smith", second: "Jones" })).toBe(false);
    });

    it("returns false when a side cannot be encoded", () => {
        expect(soundsAlike({ first: "", second: "Schmidt" })).toBe(false);
        expect(soundsAlike({ first: "👨‍👩‍👧", second: "Schmidt" })).toBe(false);
        expect(soundsAlike({ first: "e\u0301", second: "Schmidt" })).toBe(
            false,
        );
        expect(soundsAlike({ first: "مرحبا", second: "Schmidt" })).toBe(false);
        expect(soundsAlike({ first: "你好", second: "Schmidt" })).toBe(false);
        expect(soundsAlike({ first: "123", second: "456" })).toBe(false);
        expect(
            soundsAlike({
                first: "123",
                second: "456",
                algorithm: "metaphone",
            }),
        ).toBe(false);
    });

    it("matches metaphone pairs", () => {
        expect(
            soundsAlike({
                first: "Knight",
                second: "Night",
                algorithm: "metaphone",
            }),
        ).toBe(true);
        expect(
            soundsAlike({
                first: "Smith",
                second: "Jones",
                algorithm: "metaphone",
            }),
        ).toBe(false);
    });

    it.each(["soundex", "metaphone", "double-metaphone"] as const)(
        "reads an accented letter as its base letter with %s",
        (algorithm) => {
            expect(
                soundsAlike({ first: "Éric", second: "Eric", algorithm }),
            ).toBe(true);
            expect(
                soundsAlike({ first: "Søren", second: "Soren", algorithm }),
            ).toBe(true);
        },
    );

    it("handles CRLF and lone surrogates", () => {
        expect(soundsAlike({ first: "Smith\r\n", second: "Smith" })).toBe(true);
        expect(soundsAlike({ first: "\uD800", second: "\uD800" })).toBe(false);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ first: "Smith", second: "Schmidt" });
        expect(soundsAlike(input)).toBe(true);
        expect(input).toEqual({ first: "Smith", second: "Schmidt" });
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = "b".repeat(100_000);
        const started = Date.now();
        expect(soundsAlike({ first: text, second: text })).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
