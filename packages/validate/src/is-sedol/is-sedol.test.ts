import { describe, expect, it } from "vitest";
import { isSedol } from "./is-sedol.js";

describe("isSedol", () => {
    it("matches every documented example", () => {
        expect(isSedol("2046251")).toBe(true);
        expect(isSedol("2588173")).toBe(true);
        expect(isSedol("BH4HKS3")).toBe(true);
        expect(isSedol("2046252")).toBe(false);
    });

    it("accepts published SEDOLs", () => {
        expect(isSedol("2046251")).toBe(true);
        expect(isSedol("2588173")).toBe(true);
        expect(isSedol("0540528")).toBe(true);
        expect(isSedol("0798059")).toBe(true);
        expect(isSedol("bh4hks3")).toBe(true);
    });

    it("rejects vowels, a failed check and a wrong shape", () => {
        expect(isSedol("2046252")).toBe(false);
        expect(isSedol("204625")).toBe(false);
        expect(isSedol("20462511")).toBe(false);
        expect(isSedol("BACE625")).toBe(false);
        expect(isSedol("204625A")).toBe(false);
        expect(isSedol("204 6251")).toBe(false);
        expect(isSedol("")).toBe(false);
    });

    it("agrees with a generated check digit", () => {
        const alphabet = "0123456789BCDFGHJKLMNPQRSTVWXYZ";
        const weights = [1, 3, 1, 7, 3, 9];
        for (let index = 0; index < 40; index += 1) {
            let body = "";
            for (let position = 0; position < 6; position += 1) {
                body += alphabet.charAt(
                    (index * 5 + position * 3) % alphabet.length,
                );
            }
            let sum = 0;
            for (let position = 0; position < 6; position += 1) {
                const code = body.charCodeAt(position);
                const value = code >= 48 && code <= 57 ? code - 48 : code - 55;
                sum += value * (weights[position] as number);
            }
            const check = (10 - (sum % 10)) % 10;
            expect(isSedol(`${body}${check}`)).toBe(true);
            expect(isSedol(`${body}${(check + 1) % 10}`)).toBe(false);
        }
    });
});
