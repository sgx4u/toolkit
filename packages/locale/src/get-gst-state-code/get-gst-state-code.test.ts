import { describe, expect, it } from "vitest";
import { gstinStateNameByCode } from "../data/gstin-state-names.data.js";
import { getSubdivisions } from "../get-subdivisions/get-subdivisions.js";
import { getGstStateCode } from "./get-gst-state-code.js";

describe("getGstStateCode", () => {
    it("reads every name of the table and its code", () => {
        for (const [code, name] of Object.entries(gstinStateNameByCode)) {
            const expected = code === "25" ? "26" : code;

            expect(getGstStateCode(name)).toBe(expected);
            expect(getGstStateCode(name.toUpperCase())).toBe(expected);
            expect(getGstStateCode(name.replaceAll(" ", ""))).toBe(expected);
            expect(getGstStateCode(code)).toBe(expected);
        }
    });

    it.each([
        [" tamil nadu ", "33"],
        ["Tamil-Nadu", "33"],
        ["Andaman & Nicobar Islands", "35"],
        ["Jammu & Kashmir", "01"],
        ["NCT of Delhi", "07"],
        ["New Delhi", "07"],
        ["State of Kerala", "32"],
        ["Orissa", "21"],
        ["Pondicherry", "34"],
        ["Uttaranchal", "05"],
        ["Daman and Diu", "26"],
        ["Dadra & Nagar Haveli", "26"],
        ["The Dadra and Nagar Haveli and Daman and Diu", "26"],
        ["1", "01"],
        ["Goa 403001", "30"],
        ["गोवा Goa", "30"],
        ["JammuandKashmir", "01"],
        ["AndamanandNicobar Islands", "35"],
        ["DadraandNagarHaveli", "26"],
        ["AndamanAndNicobarIslands", "35"],
        ["andamanandnicobarisland", "35"],
        ["LakshadweepIslands", "31"],
        ["J&K", "01"],
        ["J and K", "01"],
        ["A&N Islands", "35"],
        ["A & N", "35"],
        ["D&D", "26"],
        ["D&NH", "26"],
        ["DNH", "26"],
        ["DNHDD", "26"],
        ["D&NH and D&D", "26"],
    ])("reads %j", (state, code) => {
        expect(getGstStateCode(state)).toBe(code);
    });

    it.each([
        ["KA", "29"],
        ["in-ka", "29"],
        ["OD", "21"],
        ["OR", "21"],
        ["UK", "05"],
        ["TS", "36"],
        ["CT", "22"],
        ["DH", "26"],
        ["LA", "38"],
        ["TN", "33"],
        ["U.P.", "09"],
        ["m.p.", "23"],
        ["U. P.", "09"],
        ["J.K.", "01"],
    ])("reads the letters %s", (letters, code) => {
        expect(getGstStateCode(letters)).toBe(code);
    });

    it.each([
        "",
        " ",
        "28",
        "00",
        "123",
        "XX",
        "IN",
        "Bengaluru",
        "constructor",
        "Nagal",
        "Jharkh",
        "Uttarakh",
        "Chigarh",
        "Aman Nicobar",
        "Kerandala",
        "U P",
        "U..P",
        "X.X.",
    ])("gives undefined for %j", (state) => {
        expect(getGstStateCode(state)).toBeUndefined();
    });

    it("reads the full name of Delhi", () => {
        expect(getGstStateCode("National Capital Territory of Delhi")).toBe(
            "07",
        );
    });

    it("reads the name and code that getSubdivisions gives each state", () => {
        for (const { code, name } of getSubdivisions("IN")) {
            const expected = getGstStateCode(code);
            expect([code, expected]).toEqual([code, expect.any(String)]);
            expect([name, getGstStateCode(name)]).toEqual([name, expected]);
        }
        expect(getGstStateCode("Telangāna")).toBe("36");
        expect(getGstStateCode("Anḍhra Pradesh")).toBe("37");
        expect(getGstStateCode("U\u0301P")).toBe("09");
    });
});
