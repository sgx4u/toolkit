import { describe, expect, it } from "vitest";
import { getSubdivision } from "./get-subdivision.js";

describe("getSubdivision", () => {
    it("reads a code in any case", () => {
        expect(getSubdivision("us-ca")).toEqual({
            code: "US-CA",
            name: "California",
            country: "US",
        });
        expect(getSubdivision("GB-ENG")?.name).toBe("England");
    });

    it("returns undefined for other text", () => {
        for (const code of ["", "US", "US-", "US-ZZ", "USA-CA", "ZZ-CA"]) {
            expect(getSubdivision(code)).toBeUndefined();
        }
    });

    it.each([
        ["NZ-MBH", "Marlborough"],
        ["GB-PTE", "Peterborough"],
        ["KZ-19", "Almaty Region"],
        ["KZ-35", "Karaganda Region"],
        ["TJ-RA", "Districts under Central Government Jurisdiction"],
        ["MX-CMX", "Mexico City"],
        ["RU-CE", "Chechnya"],
        ["RU-UD", "Udmurtia"],
        ["RU-YEV", "Jewish Autonomous Oblast"],
        ["CZ-10", "Prague"],
        ["CO-DC", "Bogotá"],
        ["KE-30", "Nairobi"],
        ["ES-M", "Madrid"],
        ["MA-TAF", "Tarfaya"],
    ])("names %s in English and in full", (code, name) => {
        expect(getSubdivision(code)?.name).toBe(name);
    });
});
