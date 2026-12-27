import { describe, expect, it } from "vitest";
import { isAbaRoutingNumber } from "../is-aba-routing-number/is-aba-routing-number.js";
import { isBankCode } from "./is-bank-code.js";

describe("isBankCode", () => {
    it("accepts the documented shapes of the named countries", () => {
        expect(isBankCode({ text: "12-34-56", country: "GB" })).toBe(true);
        expect(isBankCode({ text: "123456", country: "gb" })).toBe(true);
        expect(isBankCode({ text: "123-456", country: "AU" })).toBe(true);
        expect(isBankCode({ text: "123456", country: "AU" })).toBe(true);
        expect(isBankCode({ text: "SBIN0001234", country: "IN" })).toBe(true);
        expect(isBankCode({ text: "sbin0001234", country: "in" })).toBe(true);
        expect(isBankCode({ text: "12345-678", country: "CA" })).toBe(true);
        expect(isBankCode({ text: "067812345", country: "CA" })).toBe(true);
        expect(isBankCode({ text: "021000021", country: "US" })).toBe(true);
        expect(isBankCode({ text: "50010517", country: "DE" })).toBe(true);
        expect(isBankCode({ text: "INGB", country: "NL" })).toBe(true);
        expect(isBankCode({ text: "19043", country: "AT" })).toBe(true);
        expect(isBankCode({ text: "001", country: "BE" })).toBe(true);
        expect(isBankCode({ text: "001", country: "BR" })).toBe(true);
        expect(isBankCode({ text: "12345", country: "CH" })).toBe(true);
        expect(isBankCode({ text: "102100099996", country: "CN" })).toBe(true);
        expect(isBankCode({ text: "0800", country: "CZ" })).toBe(true);
        expect(isBankCode({ text: "1234", country: "DK" })).toBe(true);
        expect(isBankCode({ text: "2100", country: "ES" })).toBe(true);
        expect(isBankCode({ text: "405", country: "FI" })).toBe(true);
        expect(isBankCode({ text: "1", country: "FI" })).toBe(true);
        expect(isBankCode({ text: "33", country: "FI" })).toBe(true);
        expect(isBankCode({ text: "715", country: "FI" })).toBe(true);
        expect(isBankCode({ text: "7234", country: "FI" })).toBe(true);
        expect(isBankCode({ text: "10201026", country: "PL" })).toBe(true);
        expect(isBankCode({ text: "11402004", country: "PL" })).toBe(true);
        expect(isBankCode({ text: "30004", country: "FR" })).toBe(true);
        expect(isBankCode({ text: "1234567", country: "GR" })).toBe(true);
        expect(isBankCode({ text: "004", country: "HK" })).toBe(true);
        expect(isBankCode({ text: "123456", country: "IE" })).toBe(true);
        expect(isBankCode({ text: "05428", country: "IT" })).toBe(true);
        expect(isBankCode({ text: "0001", country: "JP" })).toBe(true);
        expect(isBankCode({ text: "004", country: "KR" })).toBe(true);
        expect(isBankCode({ text: "002", country: "MX" })).toBe(true);
        expect(isBankCode({ text: "1234", country: "NO" })).toBe(true);
        expect(isBankCode({ text: "123456", country: "NZ" })).toBe(true);
        expect(isBankCode({ text: "10901014", country: "PL" })).toBe(true);
        expect(isBankCode({ text: "0035", country: "PT" })).toBe(true);
        expect(isBankCode({ text: "044525225", country: "RU" })).toBe(true);
        expect(isBankCode({ text: "3300", country: "SE" })).toBe(true);
        expect(isBankCode({ text: "7171", country: "SG" })).toBe(true);
        expect(isBankCode({ text: "0200", country: "SK" })).toBe(true);
        expect(isBankCode({ text: "002", country: "TH" })).toBe(true);
        expect(isBankCode({ text: "004", country: "TW" })).toBe(true);
        expect(isBankCode({ text: "123456", country: "ZA" })).toBe(true);
        expect(isBankCode({ text: "3000401234", country: "FR" })).toBe(true);
        expect(isBankCode({ text: "0542812345", country: "IT" })).toBe(true);
        expect(isBankCode({ text: "0001123", country: "JP" })).toBe(true);
        expect(isBankCode({ text: "81234", country: "SE" })).toBe(true);
        expect(isBankCode({ text: "ingb", country: "NL" })).toBe(true);
    });

    it("rejects a wrong shape, an unknown country and empty text", () => {
        expect(isBankCode({ text: "12-34-56", country: "ZZ" })).toBe(false);
        expect(isBankCode({ text: "123-456", country: "GB" })).toBe(false);
        expect(isBankCode({ text: "12-34-56", country: "AU" })).toBe(false);
        expect(isBankCode({ text: "SBIN1001234", country: "IN" })).toBe(false);
        expect(isBankCode({ text: "123456789", country: "CA" })).toBe(false);
        expect(isBankCode({ text: "021000022", country: "US" })).toBe(false);
        expect(isBankCode({ text: "", country: "GB" })).toBe(false);
        expect(isBankCode({ text: "123456", country: "" })).toBe(false);
        expect(isBankCode({ text: "IN1B", country: "NL" })).toBe(false);
        expect(isBankCode({ text: "12345", country: "SE" })).toBe(false);
        expect(isBankCode({ text: "12", country: "CH" })).toBe(false);
        expect(isBankCode({ text: "SB1N0001234", country: "IN" })).toBe(false);
        expect(isBankCode({ text: "SBIN00012-4", country: "IN" })).toBe(false);
        expect(isBankCode({ text: "ING", country: "NL" })).toBe(false);
        expect(isBankCode({ text: "1234", country: "CH" })).toBe(true);
        expect(isBankCode({ text: "123", country: "CH" })).toBe(true);
        expect(isBankCode({ text: "123456", country: "CH" })).toBe(false);
        expect(isBankCode({ text: "123456", country: "FI" })).toBe(false);
        expect(isBankCode({ text: "12345", country: "FI" })).toBe(false);
        expect(isBankCode({ text: "99", country: "FI" })).toBe(false);
        expect(isBankCode({ text: "3", country: "FI" })).toBe(false);
        expect(isBankCode({ text: "7", country: "FI" })).toBe(false);
        expect(isBankCode({ text: "723", country: "FI" })).toBe(false);
        expect(isBankCode({ text: "7000", country: "FI" })).toBe(false);
        expect(isBankCode({ text: "7099", country: "FI" })).toBe(false);
        expect(isBankCode({ text: "7899", country: "FI" })).toBe(true);
        expect(isBankCode({ text: "10901015", country: "PL" })).toBe(false);
        expect(isBankCode({ text: "00010001", country: "PT" })).toBe(false);
        expect(isBankCode({ text: "102100099995", country: "CN" })).toBe(false);
        expect(isBankCode({ text: "10210009999", country: "CN" })).toBe(false);
    });

    it("agrees with isAbaRoutingNumber for US", () => {
        const samples = ["021000021", "011000015", "021000022", "123", ""];
        for (const text of samples) {
            expect(isBankCode({ text, country: "US" })).toBe(
                isAbaRoutingNumber(text),
            );
        }
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "12-34-56", country: "GB" });
        expect(isBankCode(input)).toBe(true);
        expect(input).toEqual({ text: "12-34-56", country: "GB" });
    });
});
