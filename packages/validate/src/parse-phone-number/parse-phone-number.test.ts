import { describe, expect, it } from "vitest";
import { parsePhoneNumber } from "./parse-phone-number.js";

describe("parsePhoneNumber", () => {
    it("splits an international number", () => {
        expect(parsePhoneNumber("+44 7400 123456")).toEqual({
            country: "GB",
            callingCode: "44",
            nationalNumber: "7400123456",
            type: "mobile",
        });
    });

    it("strips the trunk prefix and names the country of the number", () => {
        expect(
            parsePhoneNumber({ text: "020 7946 0958", country: "gb" }),
        ).toMatchObject({
            country: "GB",
            nationalNumber: "2079460958",
            type: "fixedLine",
        });
        expect(
            parsePhoneNumber({ text: "(416) 555-0123", country: "US" }),
        ).toMatchObject({ country: "CA", type: "fixedLineOrMobile" });
    });

    it.each([
        ["+1 201 555 0123", "fixedLineOrMobile"],
        ["+1 800 234 5678", "tollFree"],
        ["+1 900 234 5678", "premiumRate"],
        ["+1 500 234 5678", "personalNumber"],
        ["+91 81234 56789", "mobile"],
        ["+91 11 2345 6789", "fixedLine"],
        ["+44 56 1234 5678", "voip"],
        ["+44 76 4012 3456", "pager"],
        ["+44 55 1234 5678", "uan"],
        ["+52 55 1234 5678", "fixedLineOrMobile"],
    ])("gives the line type of %s", (text, type) => {
        expect(parsePhoneNumber(text)?.type).toBe(type);
    });

    it("gives no country for a non-geographic code", () => {
        expect(parsePhoneNumber("+800 1234 5678")).toEqual({
            country: undefined,
            callingCode: "800",
            nationalNumber: "12345678",
            type: "tollFree",
        });
    });

    it("gives undefined for what isPhoneNumber rejects", () => {
        expect(parsePhoneNumber("2015550123")).toBeUndefined();
        expect(
            parsePhoneNumber({ text: "123", country: "US" }),
        ).toBeUndefined();
        expect(
            parsePhoneNumber({ text: "2015550123", country: "ZZ" }),
        ).toBeUndefined();
    });
});
