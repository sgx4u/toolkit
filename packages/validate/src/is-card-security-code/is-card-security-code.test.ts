import { describe, expect, it } from "vitest";
import { isCardSecurityCode } from "./is-card-security-code.js";

describe("isCardSecurityCode", () => {
    it("matches every documented example", () => {
        expect(isCardSecurityCode("123")).toBe(true);
        expect(
            isCardSecurityCode({ text: "1234", brand: "american-express" }),
        ).toBe(true);
        expect(isCardSecurityCode({ text: "1234", brand: "visa" })).toBe(false);
        expect(isCardSecurityCode("12a")).toBe(false);
    });

    it("accepts 3 or 4 digits when the brand is omitted", () => {
        expect(isCardSecurityCode("1234")).toBe(true);
        expect(isCardSecurityCode("12")).toBe(false);
        expect(isCardSecurityCode("12345")).toBe(false);
        expect(isCardSecurityCode("")).toBe(false);
        expect(isCardSecurityCode("12 3")).toBe(false);
        expect(isCardSecurityCode("１２３")).toBe(false);
    });

    it("requires 3 digits for every brand other than American Express", () => {
        expect(isCardSecurityCode({ text: "123", brand: "mastercard" })).toBe(
            true,
        );
        expect(
            isCardSecurityCode({ text: "123", brand: "american-express" }),
        ).toBe(false);
    });
});
