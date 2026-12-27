import { describe, expect, it } from "vitest";
import { transliterateText } from "./transliteration.util.js";

describe("transliterateText", () => {
    it("maps letters and applies German spelling", () => {
        expect(transliterateText("Äpfel", undefined)).toBe("Apfel");
        expect(transliterateText("Äpfel", ["de"])).toBe("Aepfel");
        expect(transliterateText("Привет", undefined)).toBe("Privet");
        expect(transliterateText("", undefined)).toBe("");
    });
});
