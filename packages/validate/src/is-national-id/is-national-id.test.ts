import { describe, expect, it } from "vitest";
import { isTaxId } from "../is-tax-id/is-tax-id.js";
import { isNationalId } from "./is-national-id.js";

describe("isNationalId", () => {
    it("refuses a Mauritian number with digits after it", () => {
        const check = (text: string) => isNationalId({ text, country: "MU" });

        expect(check("L2207971502833")).toBe(true);
        expect(check("L22079715028330")).toBe(false);
    });

    it("accepts published identity numbers and rejects a bad check digit", () => {
        expect(isNationalId({ text: "234123412346", country: "IN" })).toBe(
            true,
        );
        expect(isNationalId({ text: "2341 2341 2346", country: "in" })).toBe(
            true,
        );
        expect(isNationalId({ text: "234123412347", country: "IN" })).toBe(
            false,
        );
        expect(isNationalId({ text: "39053344705", country: "BR" })).toBe(true);
        expect(isNationalId({ text: "39053344706", country: "BR" })).toBe(
            false,
        );
        expect(isNationalId({ text: "1", country: "ZZ" })).toBe(false);
    });

    it("ignores white space around the text, not a line break inside", () => {
        const check = (text: string) => isNationalId({ text, country: "IN" });

        expect(check("\t234123412346\r\n")).toBe(true);
        expect(check("234123\n412346")).toBe(false);
        expect(check("\n")).toBe(false);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "234123412346",
            country: "IN",
        });
        expect(isNationalId(input)).toBe(true);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isNationalId({ text: "1".repeat(100_000), country: "IN" })).toBe(
            false,
        );
        expect(performance.now() - start).toBeLessThan(3000);
    });
});

describe("isNationalId and company numbers", () => {
    it.each([
        ["ES", "A13585625"],
        ["ES", "B58378431"],
        ["RO", "19"],
        ["RO", "18547290"],
        ["UY", "210000010014"],
        ["PT", "500000000"],
        ["PT", "501964843"],
        ["IS", "4501830749"],
        ["ID", "013000666091000"],
        ["AO", "5401049310"],
        ["IT", "09710610602"],
        ["IT", "00743110157"],
        ["IE", "1234567WH"],
        ["TH", "0135559012628"],
        ["SE", "556036-0793"],
    ])("refuses the %s company number %s", (country, text) => {
        expect(isNationalId({ text, country })).toBe(false);
    });

    it.each([
        ["ES", "54.362.315-K"],
        ["ES", "X-2482300-W"],
        ["ES", "K1234567L"],
        ["PT", "123456789"],
        ["IS", "1201743399"],
        ["AO", "000204688CA010"],
        ["IT", "RCCMNL83S18D969H"],
        ["IE", "1234567FA"],
        ["IL", "516179157"],
    ])("accepts the %s personal number %s", (country, text) => {
        expect(isNationalId({ text, country })).toBe(true);
    });
});

describe("isNationalId and an Irish number with an H", () => {
    it("reads H as the check letter but not as the second letter", () => {
        expect(isNationalId({ text: "1000000H", country: "IE" })).toBe(true);
        expect(isNationalId({ text: "1000007BH", country: "IE" })).toBe(false);
        expect(isTaxId({ text: "1000007BH", country: "IE" })).toBe(true);
    });

    it("reads a Spanish social security serial without its leading zero", () => {
        // 281234567 mod 97 is 42; 2801234567 mod 97 is 85.
        expect(isNationalId({ text: "280123456742", country: "ES" })).toBe(
            true,
        );
        expect(isNationalId({ text: "280123456785", country: "ES" })).toBe(
            false,
        );
    });
});
