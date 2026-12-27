import { describe, expect, it } from "vitest";
import { isPhoneNumber } from "../is-phone-number/is-phone-number.js";
import { listPhoneNumberCountries } from "../list-phone-number-countries/list-phone-number-countries.js";
import { parsePhoneNumber } from "../parse-phone-number/parse-phone-number.js";
import { getExamplePhoneNumber } from "./get-example-phone-number.js";

describe("getExamplePhoneNumber", () => {
    it("gives a valid number that can be mobile for every country", () => {
        const others = listPhoneNumberCountries().filter((country) => {
            const parsed = parsePhoneNumber(getExamplePhoneNumber(country)!);
            return !/obile$/.test(parsed?.type ?? "");
        });
        expect(others).toEqual(["TA"]);
        expect(isPhoneNumber(getExamplePhoneNumber("TA")!)).toBe(true);
    });

    it("reads a code in any case and refuses others", () => {
        expect(getExamplePhoneNumber("in")).toBe("+918123456789");
        expect(getExamplePhoneNumber("ZZ")).toBeUndefined();
        expect(getExamplePhoneNumber("constructor")).toBeUndefined();
        expect(getExamplePhoneNumber("")).toBeUndefined();
    });

    it("refuses letters that only upper-case to a code", () => {
        expect(getExamplePhoneNumber("\u0131n")).toBeUndefined();
        expect(getExamplePhoneNumber("u\u017f")).toBeUndefined();
    });
});
