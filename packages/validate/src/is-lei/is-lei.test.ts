import { describe, expect, it } from "vitest";
import { isLei } from "./is-lei.js";

describe("isLei", () => {
    it("matches every documented example", () => {
        expect(isLei("HWUPKR0MPOU8FGXBT394")).toBe(true);
        expect(isLei("INR2EJN1ERAN0W5ZP974")).toBe(true);
        expect(isLei("hwupkr0mpou8fgxbt394")).toBe(true);
        expect(isLei("HWUPKR0MPOU8FGXBT395")).toBe(false);
    });

    it("accepts LEIs published by GLEIF", () => {
        expect(isLei("HWUPKR0MPOU8FGXBT394")).toBe(true);
        expect(isLei("INR2EJN1ERAN0W5ZP974")).toBe(true);
        expect(isLei("5493006MHB84DD0ZWV18")).toBe(true);
        expect(isLei("54930043XZGB27CTOV49")).toBe(true);
    });

    it("rejects a failed check digit and a wrong shape", () => {
        expect(isLei("HWUPKR0MPOU8FGXBT395")).toBe(false);
        expect(isLei("HWUPKR0MPOU8FGXBT39")).toBe(false);
        expect(isLei("HWUPKR0MPOU8FGXBT3940")).toBe(false);
        expect(isLei("HWUPKR0MPOU8FGXBT39A")).toBe(false);
        expect(isLei("HWUPKR0MPOU8FGXBT3 4")).toBe(false);
        expect(isLei("HWUPKR0MPOU8FGXB#394")).toBe(false);
        expect(isLei("")).toBe(false);
    });

    it("agrees with a generated check digit", () => {
        const body = "5493001KJTIIGC8Y1R";
        const lei = body + leiCheckDigits(body);
        expect(isLei(lei)).toBe(true);
        expect(isLei(body + "00")).toBe(lei.endsWith("00"));
        expect(isLei(`${body}99`)).toBe(lei.endsWith("99"));
    });
});

/** ISO 7064 MOD 97-10 check digits for an 18-character LEI body. */
function leiCheckDigits(body: string): string {
    const remainder = mod97ForCheck(`${body}00`);
    const check = 98 - remainder;
    return String(check).padStart(2, "0");
}

/** MOD 97-10 remainder of an already upper-case alphanumeric text. */
function mod97ForCheck(text: string): number {
    let remainder = 0;
    for (let index = 0; index < text.length; index += 1) {
        const code = text.charCodeAt(index);
        if (code >= 65 && code <= 90) {
            const expanded = code - 55;
            remainder = (remainder * 10 + Math.trunc(expanded / 10)) % 97;
            remainder = (remainder * 10 + (expanded % 10)) % 97;
            continue;
        }

        remainder = (remainder * 10 + (code - 48)) % 97;
    }

    return remainder;
}
