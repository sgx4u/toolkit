import { describe, expect, it } from "vitest";
import { isCuid } from "./is-cuid.js";

describe("isCuid", () => {
    it("accepts c followed by six or more lowercase letters or digits", () => {
        expect(isCuid("cjld2cjxh0000qzrmn831i7rn")).toBe(true);
        expect(isCuid("Cjld2cjxh0000qzrmn831i7rn")).toBe(true);
        expect(isCuid("cabc123")).toBe(true);
    });

    it("rejects another first letter, upper case and short text", () => {
        expect(isCuid("xjld2cjxh0000qzrmn831i7rn")).toBe(false);
        expect(isCuid("cJLD2CJXH0000QZRMN831I7RN")).toBe(false);
        expect(isCuid("cabc12")).toBe(false);
        expect(isCuid("cjld2-cjxh0000")).toBe(false);
        expect(isCuid("")).toBe(false);
    });
});
