import { describe, expect, it } from "vitest";
import { isPhoneNumber } from "../is-phone-number/is-phone-number.js";
import { getPhoneNumberIssue } from "./get-phone-number-issue.js";

describe("getPhoneNumberIssue", () => {
    it.each([
        ["", "US", "empty"],
        ["  ", undefined, "empty"],
        ["555-CALL", "US", "invalidCharacters"],
        ["()", "US", "invalidCharacters"],
        ["2015550123", undefined, "missingCountry"],
        ["2015550123", "ZZ", "unknownCountry"],
        ["+999 1234 5678", undefined, "unknownCallingCode"],
        ["006977488", "RW", "unknownCallingCode"],
        ["201555", "US", "tooShort"],
        ["1201555012", "US", "tooShort"],
        ["+44 7400 1234", undefined, "tooShort"],
        ["07400 1234", "GB", "tooShort"],
        ["20155501234", "US", "tooLong"],
        ["07400 123456789", "GB", "tooLong"],
        ["1".repeat(251), "US", "tooLong"],
        ["1015550123", "US", "tooShort"],
        ["0015550123", "US", "invalidNumber"],
        ["2015550123", "US", undefined],
        ["+44 7400 123456", undefined, undefined],
        ["+800 1234 5678", undefined, undefined],
        ["+800 1234", undefined, "tooShort"],
    ])("gives for %j in %s: %s", (text, country, issue) => {
        const input = country === undefined ? { text } : { text, country };
        expect(getPhoneNumberIssue(input)).toBe(issue);
        expect(isPhoneNumber(input)).toBe(issue === undefined);
    });

    it("asks for more digits between two lengths", () => {
        // Andorra has numbers of 6, 8 and 9 digits.
        expect(getPhoneNumberIssue({ text: "3123456", country: "AD" })).toBe(
            "tooShort",
        );
    });

    it("takes the bare text", () => {
        expect(getPhoneNumberIssue("+1 201 555 0123")).toBeUndefined();
    });

    it("can refuse the start of a longer number as invalid", () => {
        const text = "050 123";
        expect(getPhoneNumberIssue({ text, country: "AE" })).toBe(
            "invalidNumber",
        );
        expect(isPhoneNumber({ text: "050 123 4567", country: "AE" })).toBe(
            true,
        );
    });
});
