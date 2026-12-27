import { describe, expect, it } from "vitest";
import { isNationalId } from "../is-national-id/is-national-id.js";
import { isTaxId } from "../is-tax-id/is-tax-id.js";
import { taxIdRulesByCountry } from "../data/tax-id.data.js";
import { vatCountryRules } from "../data/vat-countries.data.js";
import { isVat } from "./is-vat.js";

describe("isVat", () => {
    it("checks the check digits of Belgium, Britain and the Netherlands", () => {
        expect(isVat("BE0428759497")).toBe(true);
        expect(isVat("BE 0428.7594-97")).toBe(true);
        expect(isVat("BE0428759498")).toBe(false);
        expect(isVat("GB123456782")).toBe(true);
        expect(isVat("GB123456783")).toBe(false);
        expect(isVat("GB123456782001")).toBe(true);
        expect(isVat("NL123456782B01")).toBe(true);
        expect(isVat("NL123456783B01")).toBe(false);
        expect(isVat({ text: "0428759497", country: "BE" })).toBe(true);
    });

    it("needs digits after X, Y or Z in a Spanish number", () => {
        expect(isVat("ESX2482300W")).toBe(true);
        expect(isVat("ESXAAAAAAAT")).toBe(false);
        expect(isTaxId({ text: "X!!!!!!!T", country: "ES" })).toBe(false);
        expect(isNationalId({ text: "XABCDEFGT", country: "ES" })).toBe(false);
    });

    it("uses patterns for other prefixes", () => {
        expect(isVat("DE136695976")).toBe(true);
        expect(isVat("DE136695977")).toBe(false);
        expect(isVat("DE12345678")).toBe(false);
        expect(isVat("FR40303265045")).toBe(true);
        expect(isVat("FR00000000000")).toBe(false);
        expect(isVat("XX123")).toBe(false);
        expect(isVat({ text: "BE0428759497", country: "NL" })).toBe(false);
        expect(isVat({ text: "1", country: "ZZ" })).toBe(false);
        expect(isVat({ text: "1", country: "XX" })).toBe(false);
        expect(isVat({ text: "1", country: "" })).toBe(false);
    });

    it.each([
        { input: "", expected: false },
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isVat(input)).toBe(expected);
    });

    it.each([
        { text: "BE428759497", options: {}, expected: true },
        {
            text: "0428759497",
            options: { country: "be" },
            expected: true,
        },
        {
            text: "BE0428759497",
            options: { country: "BE" },
            expected: true,
        },
        { text: "XX123456789", options: {}, expected: false },
        { text: "GB000000000", options: {}, expected: false },
        { text: "NL100000060B01", options: {}, expected: false },
        { text: "NL100000083B01", options: {}, expected: true },
        { text: "BE0000000097", options: {}, expected: true },
        { text: "GBGD123", options: {}, expected: true },
        {
            text: "DE 136695976",
            options: { country: "DE" },
            expected: true,
        },
        { text: "NL000099998B57", options: {}, expected: true },
        { text: "NL002455799B11", options: {}, expected: true },
        { text: "NL002455799B12", options: {}, expected: false },
        { text: "GB123456727", options: {}, expected: true },
        { text: "eſX12345674", options: {}, expected: false },
        { text: "esX1234567L", options: {}, expected: true },
        { text: "DE\t136695976", options: {}, expected: false },
        { text: "\tDE136695976\r\n", options: {}, expected: true },
        {
            text: "\n0428759497\n",
            options: { country: "BE" },
            expected: true,
        },
        { text: "DE 136-695.976", options: {}, expected: true },
    ])("returns $expected for $text", ({ text, options, expected }) => {
        expect(isVat({ text, ...options })).toBe(expected);
    });

    it("uses EL, and GR is not a known prefix", () => {
        expect(isVat("EL 094259216")).toBe(true);
        expect(isVat("GR123456789")).toBe(false);
        expect(isVat({ text: "123456789", country: "GR" })).toBe(false);
    });

    // Examples of the python-stdnum modules for these numbers.
    it.each([
        ["AT", "AT U13585627"],
        ["CH", "CHE-107.787.577 IVA"],
        ["NO", "NO 995 525 828 MVA"],
        ["FR", "FR 40 303 265 045"],
        ["FR", "FR 23 334 175 221"],
        ["GR", "EL 094259216"],
        ["DE", "DE 136695976"],
    ])("agrees with isTaxId for %s %s", (country, text) => {
        expect(isVat(text)).toBe(true);
        expect(isTaxId({ text, country })).toBe(true);
    });

    it.each([
        "CHE-107.787.578 IVA",
        "CHE-107.787.577",
        "NO 995 525 829 MVA",
        "NO995525828",
        "DEDE136695976",
        "EL123456781",
    ])("refuses %s", (text) => {
        expect(isVat(text)).toBe(false);
    });

    it("reads a Swiss or Norwegian number with the country given", () => {
        expect(isVat({ text: "CHE107787577MWST", country: "ch" })).toBe(true);
        expect(isVat({ text: "995525828MVA", country: "NO" })).toBe(true);
        expect(isVat("XI123456782")).toBe(true);
    });

    it("needs CHE on a Swiss number when country is CH", () => {
        const text = "116.281.710 MWST";
        expect(isVat({ text: `CHE-${text}`, country: "CH" })).toBe(true);
        expect(isVat({ text, country: "CH" })).toBe(false);
    });

    it("strips dots that isTaxId refuses for Estonia", () => {
        expect(isVat("EE 100.931.558")).toBe(true);
        expect(isTaxId({ text: "100.931.558", country: "EE" })).toBe(false);
        expect(isTaxId({ text: "100931558", country: "EE" })).toBe(true);
    });

    it("has every rule among the tax number rules of its country", () => {
        const taxCodes: Record<string, string> = { EL: "GR", XI: "GB" };
        for (const { code, rule } of vatCountryRules) {
            expect(taxIdRulesByCountry[taxCodes[code] ?? code]).toContain(rule);
        }
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "DE136695976", country: "DE" });
        expect(isVat(input)).toBe(true);
        expect(input).toEqual({ text: "DE136695976", country: "DE" });
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isVat(`DE${"1".repeat(100_000)}`)).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});

describe("isVat with a French key of FR", () => {
    it("reads it with and without the prefix when country is set", () => {
        expect(isVat({ text: "FR100000009", country: "FR" })).toBe(true);
        expect(isVat({ text: "FRFR100000009", country: "FR" })).toBe(true);
        expect(isVat("FRFR100000009")).toBe(true);
        expect(isVat("FR100000009")).toBe(false);
    });

    it("checks only the length of a ten-digit Bulgarian number", () => {
        expect(isVat("BG1111111111")).toBe(true);
        expect(isVat("BG175074751")).toBe(false);
    });

    it("refuses a placeholder of zeros with its letters", () => {
        expect(isVat("CHE000000000MWST")).toBe(false);
        expect(isVat("NO000000000MVA")).toBe(false);
        expect(isVat("ESU00000000")).toBe(false);
    });
});
