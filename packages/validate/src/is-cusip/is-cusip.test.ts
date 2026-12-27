import { describe, expect, it } from "vitest";
import { isCusip } from "./is-cusip.js";

describe("isCusip", () => {
    it("matches every documented example", () => {
        expect(isCusip("037833100")).toBe(true);
        expect(isCusip("594918104")).toBe(true);
        expect(isCusip("02079K305")).toBe(true);
        expect(isCusip("037833101")).toBe(false);
    });

    it("accepts published CUSIPs of well-known securities", () => {
        expect(isCusip("037833100")).toBe(true);
        expect(isCusip("594918104")).toBe(true);
        expect(isCusip("023135106")).toBe(true);
        expect(isCusip("88160R101")).toBe(true);
        expect(isCusip("037833100".toLowerCase())).toBe(true);
        expect(isCusip("02079k305")).toBe(true);
    });

    it("accepts the extra CUSIP characters and rejects a wrong shape", () => {
        expect(isCusip(withCusipCheck("1234567*"))).toBe(true);
        expect(isCusip(withCusipCheck("1234567@"))).toBe(true);
        expect(isCusip(withCusipCheck("1234567#"))).toBe(true);
        expect(isCusip("03783310")).toBe(false);
        expect(isCusip("0378331000")).toBe(false);
        expect(isCusip("03783310A")).toBe(false);
        expect(isCusip("037833 100")).toBe(false);
        expect(isCusip("")).toBe(false);
    });

    it("agrees with a generated check digit", () => {
        const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*@#";
        for (let index = 0; index < 40; index += 1) {
            let body = "";
            for (let position = 0; position < 8; position += 1) {
                body += alphabet.charAt(
                    (index * 7 + position * 3) % alphabet.length,
                );
            }
            const cusip = withCusipCheck(body);
            expect(isCusip(cusip)).toBe(true);
            const wrong = `${body}${(Number(cusip.charAt(8)) + 1) % 10}`;
            expect(isCusip(wrong)).toBe(false);
        }
    });
});

/** Appends the CUSIP check digit to an 8-character body. */
function withCusipCheck(body: string): string {
    let sum = 0;
    for (let index = 0; index < 8; index += 1) {
        const code = body.charCodeAt(index);
        let value: number;
        if (code >= 48 && code <= 57) value = code - 48;
        else if (code >= 65 && code <= 90) value = code - 55;
        else if (code === 42) value = 36;
        else if (code === 64) value = 37;
        else value = 38;
        if (index % 2 === 1) value *= 2;
        sum += Math.trunc(value / 10) + (value % 10);
    }

    return `${body}${(10 - (sum % 10)) % 10}`;
}
