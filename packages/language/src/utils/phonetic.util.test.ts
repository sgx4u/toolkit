import { describe, expect, it } from "vitest";
import { readPhoneticLetters } from "./phonetic.util.js";

describe("readPhoneticLetters", () => {
    it("keeps ASCII letters after stripping accents", () => {
        expect(readPhoneticLetters("Éric")).toBe("ERIC");
        expect(readPhoneticLetters("123")).toBe("");
        expect(readPhoneticLetters("")).toBe("");
        expect(readPhoneticLetters("e\u0301")).toBe("E");
    });
});
