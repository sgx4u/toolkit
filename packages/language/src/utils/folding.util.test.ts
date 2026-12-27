import { describe, expect, it } from "vitest";
import { foldText, normalizeText } from "./folding.util.js";

describe("foldText", () => {
    it("composes accents and straightens the apostrophe", () => {
        expect(foldText("cafe\u0301")).toBe("caf\u00e9");
        expect(foldText("banana’s")).toBe("banana's");
        expect(foldText("plain")).toBe("plain");
    });
});

describe("normalizeText", () => {
    it("cuts a run of marks past 30 and keeps a shorter one", () => {
        const marks = "\u0316".repeat(30);
        expect(normalizeText(`a${marks}`, "NFD")).toBe(`a${marks}`);
        expect(normalizeText(`a${marks}\u0316b`, "NFD")).toBe(`a${marks}b`);
    });
});
