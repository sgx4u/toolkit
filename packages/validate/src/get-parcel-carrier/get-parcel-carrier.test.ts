import { describe, expect, it } from "vitest";
import { isTrackingNumber } from "../is-tracking-number/is-tracking-number.js";
import { getParcelCarrier } from "./get-parcel-carrier.js";

/** The UPU S10 check digit of eight serial digits. */
function s10CheckDigit(serial: string): number {
    const weights = [8, 6, 4, 2, 3, 5, 9, 7];
    let sum = 0;
    for (let index = 0; index < 8; index += 1) {
        sum += Number(serial.charAt(index)) * weights[index]!;
    }

    const remainder = sum % 11;
    if (remainder === 1) return 0;
    if (remainder === 0) return 5;

    return 11 - remainder;
}

describe("getParcelCarrier", () => {
    it("matches every documented example", () => {
        expect(getParcelCarrier("1Z5R89390357567127")).toBe("ups");
        expect(getParcelCarrier("986578788855")).toBe("fedex");
        expect(getParcelCarrier("9101123456789000000013")).toBe("usps");
        expect(getParcelCarrier("RB123456785US")).toBe("usps");
        expect(getParcelCarrier("3318810025")).toBe("dhl");
        expect(getParcelCarrier("9261292700768711948021")).toBe("usps");
        expect(getParcelCarrier("")).toBeUndefined();
    });

    it.each([
        { value: "1Z879E930346834440", expected: "ups" },
        { value: "1Z410E7W0392751591", expected: "ups" },
        { value: "1Z8V92A70367203024", expected: "ups" },
        { value: " 1 Z 8 V 9 2 A 7 0 3 6 7 2 0 3 0 2 4 ", expected: "ups" },
        { value: "1ZXX3150YW44070023", expected: "ups" },
        { value: "1z5r89390357567127", expected: "ups" },
        { value: "1Z5R89-3903-5756-7127", expected: "ups" },
        { value: "477179081230", expected: "fedex" },
        { value: "799531274483", expected: "fedex" },
        { value: "790535312317", expected: "fedex" },
        { value: " 7 9 0 5 3 5 3 1 2 3 1 7 ", expected: "fedex" },
        { value: "974367662710", expected: "fedex" },
        { value: "61299998820821171811", expected: "fedex" },
        {
            value: " 6 1 2 9 9 9 9 8 8 2 0 8 2 1 1 7 1 8 1 1 ",
            expected: "fedex",
        },
        { value: "0414 4176 0228 964", expected: "fedex" },
        { value: "5682 8361 0012 000", expected: "fedex" },
        { value: "5682 8361 0012 734", expected: "fedex" },
        { value: "9611020987654312345672", expected: "fedex" },
        { value: "9505 5110 6960 5048 6006 24", expected: "usps" },
        { value: "9400 1112 0108 0805 4830 16", expected: "usps" },
        { value: "9361 2898 7870 0317 6337 95", expected: "usps" },
        { value: "9405803699300124287899", expected: "usps" },
        { value: "91011234567890000006", expected: "usps" },
        { value: "0307 1790 0005 2348 3741", expected: "usps" },
        {
            value: " 0 3 0 7   1 7 9 0   0 0 0 5   2 3 4 8   3 7 4 1 ",
            expected: "usps",
        },
        { value: "7112 3456 7891 2345 6787", expected: "usps" },
        { value: "7196 9010 7560 0307 7385", expected: "usps" },
        { value: "rb123456785us", expected: "usps" },
        { value: "RB 1234 5678 5 US", expected: "usps" },
        { value: "8487135506", expected: "dhl" },
        { value: "3318810036", expected: "dhl" },
        { value: " 3 3 1 8 8 1 0 0 3 6 ", expected: "dhl" },
        { value: "3318810014", expected: "dhl" },
    ])("returns $expected for published $value", ({ value, expected }) => {
        expect(getParcelCarrier(value)).toBe(expected);
    });

    it.each([
        "2Z5R89390357567127",
        "1A5R89390357567127",
        "1Z1111111111111111",
        "996578788855",
        "9261292700768711948020",
        "5682 8361 0012 732",
        "9600000000000000000001",
        "RB123456786US",
        "RB123456785XX",
        "3318810010",
        "3318810034",
        "3318810011",
        "73891051146",
        "1001921334250001000300779017972697",
        "00 0123 4500 0000 0027",
        "92748931507708513018050063",
        "Hello",
        " ",
        "1Z5R8939035756712A",
    ])("returns undefined for %s", (value) => {
        expect(getParcelCarrier(value)).toBeUndefined();
    });

    it.each([
        { input: "👨‍👩‍👧", expected: undefined },
        { input: "e\u0301", expected: undefined },
        { input: "\r\n", expected: undefined },
        { input: "\uD800", expected: undefined },
        { input: "مرحبا", expected: undefined },
        { input: "你好", expected: undefined },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(getParcelCarrier(input)).toBe(expected);
    });

    it("accepts every published USPS 20- and 22-digit form", () => {
        expect(getParcelCarrier("03071790000523483741")).toBe("usps");
        expect(getParcelCarrier("71123456789123456787")).toBe("usps");
        expect(getParcelCarrier("71969010756003077385")).toBe("usps");
        expect(getParcelCarrier("9505511069605048600624")).toBe("usps");
        expect(getParcelCarrier("9101123456789000000013")).toBe("usps");
        expect(getParcelCarrier("9400111201080805483016")).toBe("usps");
        expect(getParcelCarrier("9361289878700317633795")).toBe("usps");
        expect(getParcelCarrier("9405803699300124287899")).toBe("usps");
        expect(getParcelCarrier("03071790000523483742")).not.toBe("usps");
        expect(getParcelCarrier("92748931507708513018050063")).toBeUndefined();
        expect(
            getParcelCarrier("420221539101026837331000039521"),
        ).toBeUndefined();
        expect(
            getParcelCarrier("4201028200009261290113185417468510"),
        ).toBeUndefined();
    });

    it("returns usps when a 20- or 22-digit number also fits FedEx", () => {
        expect(getParcelCarrier("9261292700768711948021")).toBe("usps");
        expect(getParcelCarrier("92111234567890000002")).toBe("usps");
        expect(getParcelCarrier("9611020987654312345672")).toBe("fedex");
    });

    it("agrees with a brute-force DHL and S10 check digit", () => {
        for (let check = 0; check <= 9; check += 1) {
            const dhl = `331881002${check}`;
            expect(getParcelCarrier(dhl) === "dhl").toBe(
                331881002 % 7 === check,
            );
        }

        const serials = ["12345678", "00000000", "00000001", "87654321"];
        for (const serial of serials) {
            const expected = s10CheckDigit(serial);
            for (let check = 0; check <= 9; check += 1) {
                const value = `RB${serial}${check}US`;
                expect(getParcelCarrier(value) === "usps").toBe(
                    check === expected,
                );
            }
        }
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(getParcelCarrier("1".repeat(100_000))).toBeUndefined();
        expect(performance.now() - start).toBeLessThan(3000);
    });

    // Examples of the UPU S10-12 standard, DHL's tracking push reference and
    // Amazon's shipping push notification guide.
    it.each([
        ["EE123456785KR", "postal"],
        ["RR876543216ER", "postal"],
        ["VA456789015KG", "postal"],
        ["CP654321092GM", "postal"],
        ["CV010000155UA", "postal"],
        ["EE 876 543 216 CA", "postal"],
        ["JD014600006281230701", "dhl"],
        ["jd01 4600 0062 8123 0702", "dhl"],
        ["TBA123456789000", "amazon"],
        ["TBA987654321000", "amazon"],
    ])("reads %s as %s", (text, carrier) => {
        expect(getParcelCarrier(text)).toBe(carrier);
        expect(isTrackingNumber({ text, carrier })).toBe(true);
    });

    it.each([
        "EE123456784KR",
        "EE123456785ZZ",
        "E1123456785KR",
        "JD01460000628123070",
        "TBA12345678900",
        "TBA1234567890000",
    ])("refuses %s", (text) => {
        expect(getParcelCarrier(text)).toBeUndefined();
    });

    it("takes a United States postal number as postal when asked", () => {
        const text = "RB123456785US";
        expect(getParcelCarrier(text)).toBe("usps");
        expect(isTrackingNumber({ text, carrier: "postal" })).toBe(true);
    });
});
