import { describe, expect, it } from "vitest";
import { readPhoneNumber } from "./phone-number.util.js";

describe("readPhoneNumber", () => {
    it("returns the national number of an accepted input", () => {
        expect(readPhoneNumber("2015550123", "US")).toEqual({
            callingCode: "1",
            national: "2015550123",
            region: "US",
        });
        expect(readPhoneNumber("+39 06 1234 5678", undefined)).toEqual({
            callingCode: "39",
            national: "0612345678",
            region: "IT",
        });
        expect(readPhoneNumber("+883 330 1800 7401", undefined)).toEqual({
            callingCode: "883",
            national: "33018007401",
            region: undefined,
        });
    });

    it("returns undefined for input isPhoneNumber rejects", () => {
        expect(readPhoneNumber("2015550123", undefined)).toBeUndefined();
        expect(readPhoneNumber("123", "US")).toBeUndefined();
        expect(readPhoneNumber("", "US")).toBeUndefined();
    });
});
