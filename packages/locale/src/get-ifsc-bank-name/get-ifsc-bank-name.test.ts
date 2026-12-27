import { describe, expect, it } from "vitest";
import { getIfscBankName } from "./get-ifsc-bank-name.js";

describe("getIfscBankName", () => {
    it.each([
        ["SBIN0001234", "State Bank of India"],
        [" hdfc0000001 ", "HDFC Bank"],
        ["ICIC0000001", "ICICI Bank"],
        ["UTIB0000001", "Axis Bank"],
        ["PUNB0000001", "Punjab National Bank"],
        ["CSBK0000001", "CSB Bank"],
        // Another bank uses this code, which starts with the letters of HDFC.
        ["HDFC0CAACOB", "HDFC Bank"],
    ])("names the bank of %j", (text, name) => {
        expect(getIfscBankName(text)).toBe(name);
    });

    it.each(["", "HDFC", "HDFC1000001", "ZZZZ0000001", "ALLA0210000"])(
        "gives nothing for %j",
        (text) => {
            expect(getIfscBankName(text)).toBeUndefined();
        },
    );
});
