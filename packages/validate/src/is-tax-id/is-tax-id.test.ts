import { describe, expect, it } from "vitest";
import { isNationalId } from "../is-national-id/is-national-id.js";
import { isTaxId } from "./is-tax-id.js";

describe("isTaxId", () => {
    it("accepts published tax numbers and rejects a bad check digit", () => {
        expect(isTaxId({ text: "AAPPV8261K", country: "IN" })).toBe(true);
        expect(isTaxId({ text: "aappv8261k", country: "in" })).toBe(true);
        expect(isTaxId({ text: "AAPPV82611", country: "IN" })).toBe(false);
        expect(isTaxId({ text: "36574261809", country: "DE" })).toBe(true);
        expect(isTaxId({ text: "1", country: "DE" })).toBe(false);
        expect(isTaxId({ text: "39053344705", country: "BR" })).toBe(true);
        expect(isTaxId({ text: "39053344706", country: "BR" })).toBe(false);
        expect(isTaxId({ text: "1", country: "ZZ" })).toBe(false);
    });

    it("ignores white space around the text, not a line break inside", () => {
        for (const [country, text] of [
            ["IN", "AAPPV8261K"],
            ["DE", "36574261809"],
            ["FR", "FR100000009"],
        ] as const) {
            expect(isTaxId({ text: `\t${text}\r\n`, country })).toBe(true);
        }
        expect(isTaxId({ text: "AAPPV\n8261K", country: "IN" })).toBe(false);
        expect(isTaxId({ text: "\n", country: "IN" })).toBe(false);
    });

    it("takes eleven digits as a German Steuernummer", () => {
        const text = "36574261808";
        expect(isTaxId({ text, country: "DE" })).toBe(true);
        expect(isNationalId({ text, country: "DE" })).toBe(false);
    });

    it("leaves a German social insurance number to isNationalId", () => {
        const text = "15 070649 C 103";
        expect(isNationalId({ text, country: "DE" })).toBe(true);
        expect(isTaxId({ text, country: "DE" })).toBe(false);
        expect(isNationalId({ text: "15 070649 C 104", country: "DE" })).toBe(
            false,
        );
    });

    it("knows the state codes of an Indian GSTIN", () => {
        expect(isTaxId({ text: "38AAPPV8261K1ZO", country: "IN" })).toBe(true);
        expect(isTaxId({ text: "39AAPPV8261K1ZM", country: "IN" })).toBe(false);
        // Both check digits are right: only the state code is wrong.
        expect(isTaxId({ text: "28AAPPV8261K1ZP", country: "IN" })).toBe(false);
        expect(isTaxId({ text: "99AAPPV8261K1ZG", country: "IN" })).toBe(false);
    });

    it("knows the holder letters of an Indian PAN", () => {
        expect(isTaxId({ text: "AAPTV8261K", country: "IN" })).toBe(true);
        expect(isTaxId({ text: "AAPKV8261K", country: "IN" })).toBe(false);
    });

    it("accepts an ITIN and rejects a serial of 0000", () => {
        expect(isTaxId({ text: "960-70-1234", country: "US" })).toBe(true);
        expect(isTaxId({ text: "960-69-1234", country: "US" })).toBe(false);
        expect(isNationalId({ text: "536-90-4399", country: "US" })).toBe(true);
        expect(isNationalId({ text: "536-90-0000", country: "US" })).toBe(
            false,
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "AAPPV8261K", country: "IN" });
        expect(isTaxId(input)).toBe(true);
        expect(input).toEqual({ text: "AAPPV8261K", country: "IN" });
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isTaxId({ text: "1".repeat(100_000), country: "IN" })).toBe(
            false,
        );
        expect(performance.now() - start).toBeLessThan(3000);
    });
});

describe("isTaxId edge cases", () => {
    it.each([
        ["TW", "12345678"],
        ["AZ", "1234567890"],
        ["NL", "000000000"],
        ["IL", "0"],
    ])("refuses the %s number %s", (country, text) => {
        expect(isTaxId({ text, country })).toBe(false);
    });

    it.each([
        ["TW", "04595257"],
        ["AZ", "5VBK5VR"],
        ["AZ", "1231231261"],
        ["ES", "A13585625"],
        ["PT", "501964843"],
        ["FR", "FR100000009"],
        ["FR", "FRFR100000009"],
    ])("accepts the %s number %s", (country, text) => {
        expect(isTaxId({ text, country })).toBe(true);
    });
});

describe("isTaxId and company-only forms", () => {
    it.each([
        ["AO", "5401049310"],
        ["IT", "09710610602"],
        ["IE", "1234567WH"],
    ])("accepts the %s company number %s", (country, text) => {
        expect(isTaxId({ text, country })).toBe(true);
    });

    it("checks the ninth character of a Peruvian number, not an eighth", () => {
        expect(isTaxId({ text: "12345678", country: "PE" })).toBe(true);
        expect(isTaxId({ text: "123456789", country: "PE" })).toBe(false);
    });

    it("refuses a Swiss number of zeros with or without CHE", () => {
        for (const text of ["000000000", "000.000.000", "CHE000000000"]) {
            expect(isTaxId({ text, country: "CH" })).toBe(false);
        }
    });

    it("checks only the shape of a ten-digit Bulgarian number", () => {
        expect(isTaxId({ text: "BG1111111111", country: "BG" })).toBe(true);
    });
});
