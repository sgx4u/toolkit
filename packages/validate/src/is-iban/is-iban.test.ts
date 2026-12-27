import { describe, expect, it } from "vitest";
import { isIban } from "./is-iban.js";

describe("isIban", () => {
    it("checks published examples", () => {
        expect(isIban("GB82WEST12345698765432")).toBe(true);
        expect(isIban("DE89370400440532013000")).toBe(true);
        expect(isIban("GB82 WEST 1234 5698 7654 32")).toBe(true);
        expect(isIban("GB82WEST12345698765433")).toBe(false);
        expect(isIban("GB82 WEST 1234 5698 7654 33")).toBe(false);
        expect(isIban("XX00")).toBe(false);
        expect(isIban("")).toBe(false);
        expect(isIban("GB82WEST1234569876543")).toBe(false);
        expect(isIban("XX82WEST12345698765432")).toBe(false);
        expect(isIban("GB82WEST12345698765432\t")).toBe(false);
    });

    it("accepts a valid IBAN of a country added from the registry", () => {
        expect(isIban("BI1320001100010000123456789")).toBe(true);
        for (const [country, length] of [
            ["BI", 27],
            ["RU", 33],
            ["SV", 28],
            ["LY", 25],
            ["OM", 23],
            ["YE", 30],
        ] as const) {
            const iban = buildIban(country, "1".repeat(length - 4));
            expect(iban).toHaveLength(length);
            expect(isIban(iban)).toBe(true);
        }
    });

    it("rejects the wrong length for an added country", () => {
        expect(isIban(buildIban("RU", "1".repeat(28)))).toBe(false);
        expect(isIban(buildIban("RU", "1".repeat(30)))).toBe(false);
        expect(isIban(buildIban("SV", "1".repeat(23)))).toBe(false);
        expect(isIban(buildIban("LY", "1".repeat(22)))).toBe(false);
    });

    it("rejects the check digits that are never issued", () => {
        // Each pair leaves the same mod-97 remainder, so only one is issued.
        for (const [issued, unissued, basic] of [
            ["97", "00", findBasic("97")],
            ["98", "01", findBasic("98")],
            ["02", "99", findBasic("02")],
        ] as const) {
            expect(isIban(`GB${issued}${basic}`)).toBe(true);
            expect(isIban(`GB${unissued}${basic}`)).toBe(false);
        }
    });

    it("returns false for an unknown country", () => {
        expect(isIban(buildIban("ZZ", "1".repeat(20)))).toBe(false);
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
        expect(isIban(input)).toBe(expected);
    });

    it.each([
        { input: "ſK3112000000198742637541", expected: false },
        { input: "SK3112000000198742637541", expected: true },
        { input: "sk3112000000198742637541", expected: true },
        { input: "GB82-WEST-1234-5698-7654-32", expected: false },
        { input: "1282WEST12345698765432", expected: false },
        { input: "GBA2WEST12345698765432", expected: false },
        { input: "1B82WEST12345698765432", expected: false },
        { input: "G182WEST12345698765432", expected: false },
        { input: "GB8AWEST12345698765432", expected: false },
        { input: "GB82WEST1234569876543!", expected: false },
    ])("handles $input", ({ input, expected }) => {
        expect(isIban(input)).toBe(expected);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isIban(`GB82${"1".repeat(100_000)}`)).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});

/** Builds an IBAN with correct mod-97 check digits for a test. */
function buildIban(country: string, basic: string): string {
    const rearranged = `${basic}${country}00`;
    const numeric = Array.from(rearranged)
        .map((character) => String(parseInt(character, 36)))
        .join("");
    let remainder = 0;
    for (const digit of numeric) {
        remainder = (remainder * 10 + Number(digit)) % 97;
    }

    return `${country}${String(98 - remainder).padStart(2, "0")}${basic}`;
}

/** Finds a British account part whose check digits are `checkDigits`. */
function findBasic(checkDigits: string): string {
    for (let account = 0; account < 1000; account += 1) {
        const basic = `WEST123456${String(account).padStart(8, "0")}`;
        if (buildIban("GB", basic).slice(2, 4) === checkDigits) return basic;
    }

    throw new Error(`no account has check digits ${checkDigits}`);
}
