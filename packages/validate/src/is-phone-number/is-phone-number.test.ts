import { describe, expect, it } from "vitest";
import { isPhoneNumber } from "./is-phone-number.js";

describe("isPhoneNumber", () => {
    it("accepts national and international numbers for a country", () => {
        expect(isPhoneNumber({ text: "2015550123", country: "US" })).toBe(true);
        expect(isPhoneNumber({ text: "12015550123", country: "US" })).toBe(
            true,
        );
        expect(isPhoneNumber({ text: "+1 201 555 0123", country: "us" })).toBe(
            true,
        );
        expect(isPhoneNumber("+1 201 555 0123")).toBe(true);
        expect(
            isPhoneNumber({ text: "011 44 7400 123456", country: "US" }),
        ).toBe(true);
        expect(isPhoneNumber({ text: "07400123456", country: "GB" })).toBe(
            true,
        );
        expect(isPhoneNumber({ text: "8123456789", country: "IN" })).toBe(true);
        expect(isPhoneNumber({ text: "08123456789", country: "IN" })).toBe(
            true,
        );
    });

    it.each([
        ["006977488", "RW"],
        ["81087710009736", "KZ"],
        ["81083478009898", "RU"],
    ])(
        "rejects %j, whose dialling prefix no calling code follows",
        (text, country) => {
            expect(isPhoneNumber({ text, country })).toBe(false);
        },
    );

    it("rejects a national number without a country and an unknown country", () => {
        expect(isPhoneNumber("2015550123")).toBe(false);
        expect(isPhoneNumber({ text: "2015550123", country: "ZZ" })).toBe(
            false,
        );
        expect(isPhoneNumber({ text: "123", country: "US" })).toBe(false);
        expect(isPhoneNumber({ text: "2015550123", country: "" })).toBe(false);
    });

    it("accepts a valid number of another region that shares the calling code", () => {
        expect(isPhoneNumber({ text: "4165550123", country: "US" })).toBe(true);
        expect(isPhoneNumber({ text: "2015550123", country: "CA" })).toBe(true);
        expect(isPhoneNumber({ text: "07624369230", country: "GB" })).toBe(
            true,
        );
    });

    it("accepts a valid international number even when country names another plan", () => {
        expect(isPhoneNumber({ text: "+447400123456", country: "US" })).toBe(
            true,
        );
    });

    it("covers prefix transforms, non-geographic numbers and rejected punctuation", () => {
        expect(isPhoneNumber({ text: "6472592", country: "BM" })).toBe(true);
        expect(isPhoneNumber({ text: "16472592", country: "BM" })).toBe(false);
        expect(isPhoneNumber("+883 330 1800 7401")).toBe(true);
        expect(isPhoneNumber({ text: "0088333018007401", country: "HR" })).toBe(
            true,
        );
        expect(isPhoneNumber({ text: "2015550123x", country: "US" })).toBe(
            false,
        );
        expect(isPhoneNumber({ text: "+", country: "US" })).toBe(false);
        expect(isPhoneNumber({ text: "02015550123", country: "US" })).toBe(
            false,
        );
        expect(isPhoneNumber({ text: "0112015550123", country: "US" })).toBe(
            true,
        );
        expect(isPhoneNumber("+0123")).toBe(false);
        expect(isPhoneNumber("+9991234567")).toBe(false);
        expect(isPhoneNumber({ text: "88005553535", country: "RU" })).toBe(
            true,
        );
        expect(isPhoneNumber({ text: "8001234567", country: "RU" })).toBe(true);
        expect(isPhoneNumber({ text: "3108510", country: "US" })).toBe(true);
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
        expect(isPhoneNumber(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "2015550123", country: "US" });
        expect(isPhoneNumber(input)).toBe(true);
        expect(input).toEqual({ text: "2015550123", country: "US" });
    });

    it.each([
        "+1\u00a0201\u00a0555\u00a00123",
        "+1\u202f201\u202f555\u202f0123",
        "+1\t201\t555\t0123",
        "(201) 555\u20110123",
        "201\u2010555\u20130123",
        "\uff0b\uff11 \uff12\uff10\uff11 \uff15\uff15\uff15 \uff10\uff11\uff12\uff13",
        "\u202a+1 201 555 0123\u202c",
    ])("reads the pasted number %j", (text) => {
        expect(isPhoneNumber({ text, country: "US" })).toBe(true);
    });

    it("reads the digits of other scripts", () => {
        expect(
            isPhoneNumber(
                "+\u096a\u096a \u096d\u096a\u0966\u0966 \u0967\u0968\u0969\u096a\u096b\u096c",
            ),
        ).toBe(true);
        expect(
            isPhoneNumber({
                text: "\u0660\u0661\u0660\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667",
                country: "EG",
            }),
        ).toBe(true);
    });

    it("does not ignore a line break or a second plus", () => {
        expect(isPhoneNumber("+1 201 555\n0123")).toBe(false);
        expect(isPhoneNumber("++1 201 555 0123")).toBe(false);
    });

    it("reads text of up to 250 characters", () => {
        const pad = (length: number): string =>
            `201${" ".repeat(length - 10)}5550123`;
        expect(isPhoneNumber({ text: pad(250), country: "US" })).toBe(true);
        expect(isPhoneNumber({ text: pad(251), country: "US" })).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isPhoneNumber("1".repeat(100_000))).toBe(false);
        expect(
            isPhoneNumber({ text: "1".repeat(100_000), country: "US" }),
        ).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
