import { describe, expect, it } from "vitest";
import { phoneExampleByCountry } from "../data/phone-number-example.data.js";
import { formatPhoneNumber } from "../format-phone-number/format-phone-number.js";
import { parsePhoneNumber } from "../parse-phone-number/parse-phone-number.js";
import { getPartialPhoneNumberCountry } from "./get-partial-phone-number-country.js";

/** The answer after each key of `typed`. */
function type(typed: string, country?: string): (string | undefined)[] {
    return [...typed].map((_, index) =>
        getPartialPhoneNumberCountry({
            text: typed.slice(0, index + 1),
            ...(country === undefined ? {} : { country }),
        }),
    );
}

describe("getPartialPhoneNumberCountry", () => {
    it("follows the typing", () => {
        expect(type("+1416")).toEqual([undefined, "US", "US", "US", "CA"]);
        expect(type("+44")).toEqual([undefined, undefined, "GB"]);
        expect(type("+353")).toEqual([undefined, undefined, undefined, "IE"]);
        expect(getPartialPhoneNumberCountry("+91 98")).toBe("IN");
    });

    it.each([
        ["+1264", "AI"],
        ["+1 (876) 5", "JM"],
        ["+441534", "JE"],
        ["+447624", "IM"],
        ["+7701", "KZ"],
        ["+7495", "RU"],
        ["+7 800", "RU"],
        ["+3906698", "VA"],
        ["+3906", "IT"],
        ["+4779", "SJ"],
        ["+35818", "AX"],
        ["+59996", "CW"],
        ["\uff0b\u0661\u0664\u0661\u0666", "CA"],
        ["Tel: +1-416", "CA"],
    ])("reads %s as %s", (text, country) => {
        expect(getPartialPhoneNumberCountry(text)).toBe(country);
    });

    it("keeps the current country while it is still possible", () => {
        expect(
            getPartialPhoneNumberCountry({ text: "+1", country: "ca" }),
        ).toBe("CA");
        expect(type("+447", "JE")).toEqual([undefined, undefined, "JE", "JE"]);
        expect(
            getPartialPhoneNumberCountry({ text: "+14", country: "GB" }),
        ).toBe("US");
        expect(
            getPartialPhoneNumberCountry({ text: "+1416", country: "US" }),
        ).toBe("CA");
        expect(
            getPartialPhoneNumberCountry({ text: "+212", country: "EH" }),
        ).toBe("EH");
    });

    it("reads past a trunk prefix typed after the calling code", () => {
        expect(getPartialPhoneNumberCountry("+44 (0)1534")).toBe("JE");
        expect(
            getPartialPhoneNumberCountry({ text: "+44 (0", country: "JE" }),
        ).toBe("JE");
    });

    it("reads digits that fit no country as far as they do", () => {
        expect(getPartialPhoneNumberCountry("+1 111")).toBe("US");
        expect(
            getPartialPhoneNumberCountry({ text: "+1 111", country: "CA" }),
        ).toBe("CA");
        expect(getPartialPhoneNumberCountry(`+1416${"0".repeat(40)}`)).toBe(
            "CA",
        );
    });

    it("gives nothing for an unfinished, unknown or countryless code", () => {
        for (const text of ["+", "+3", "+999", "+0", "+800", "+80012345678"]) {
            expect(
                getPartialPhoneNumberCountry({ text, country: "US" }),
            ).toBeUndefined();
        }
    });

    it("keeps the country of text without a +", () => {
        expect(
            getPartialPhoneNumberCountry({ text: "416", country: "gb" }),
        ).toBe("GB");
        expect(getPartialPhoneNumberCountry({ text: "", country: "US" })).toBe(
            "US",
        );
        expect(
            getPartialPhoneNumberCountry({ text: "416", country: "ZZ" }),
        ).toBeUndefined();
        expect(getPartialPhoneNumberCountry("416")).toBeUndefined();
    });

    it("agrees with parsePhoneNumber on every example number", () => {
        const wrong: string[] = [];
        for (const [country, national] of Object.entries(
            phoneExampleByCountry,
        )) {
            const e164 = formatPhoneNumber({
                text: national,
                country,
                format: "e164",
            })!;
            const own = parsePhoneNumber(e164)!.country;
            if (getPartialPhoneNumberCountry(e164) !== own) wrong.push(e164);
            // With the right country in the picker, no key moves it away.
            const moved = type(e164, own).some(
                (answer) => answer !== undefined && answer !== own,
            );
            if (moved) wrong.push(`${country} ${e164}`);
        }
        expect(wrong).toEqual([]);
    });
});
