import { describe, expect, it } from "vitest";
import { readTaxNumber } from "./read-tax-number.util.js";

describe("readTaxNumber", () => {
    it("reads the number of the asked length only", () => {
        expect(readTaxNumber(" aappv-8261 k ", 10)).toBe("AAPPV8261K");
        expect(readTaxNumber("AAPPV8261K", 15)).toBeUndefined();
        expect(readTaxNumber("27AAPFU0939F1ZV", 15)).toBe("27AAPFU0939F1ZV");
        expect(readTaxNumber("27AAPFU0939F1ZW", 15)).toBeUndefined();
    });
});
