import { describe, expect, it } from "vitest";
import { phonePlanByCountry } from "../data/phone-number.data.js";
import { formatPhoneNumber } from "../format-phone-number/format-phone-number.js";
import { listPhoneNumberCountries } from "../list-phone-number-countries/list-phone-number-countries.js";
import { formatPartialPhoneNumber } from "./format-partial-phone-number.js";

/** What the field shows after each key of `typed`. */
function type(typed: string, country?: string): string[] {
    return [...typed].map((_, index) =>
        formatPartialPhoneNumber({
            text: typed.slice(0, index + 1),
            ...(country === undefined ? {} : { country }),
        }),
    );
}

describe("formatPartialPhoneNumber", () => {
    it("groups a United States number key by key", () => {
        expect(type("2015550123", "US")).toEqual([
            "2",
            "20",
            "(201)",
            "(201) 5",
            "(201) 55",
            "(201) 555",
            "(201) 555-0",
            "(201) 555-01",
            "(201) 555-012",
            "(201) 555-0123",
        ]);
        expect(
            formatPartialPhoneNumber({ text: "1201555", country: "us" }),
        ).toBe("1 (201) 555");
    });

    it("groups with and without the trunk prefix", () => {
        expect(
            formatPartialPhoneNumber({ text: "02079460", country: "GB" }),
        ).toBe("020 7946 0");
        expect(
            formatPartialPhoneNumber({ text: "2079460958", country: "GB" }),
        ).toBe("20 7946 0958");
        expect(
            formatPartialPhoneNumber({ text: "88001234567", country: "RU" }),
        ).toBe("8 (800) 123-45-67");
    });

    it("takes a trunk prefix that only the format rules write", () => {
        expect(
            formatPartialPhoneNumber({ text: "80293430682", country: "BY" }),
        ).toBe("8 029 343-06-82");
        expect(
            formatPartialPhoneNumber({ text: "88001234567", country: "BY" }),
        ).toBe("8 800 123 4567");
        expect(
            formatPartialPhoneNumber({ text: "060357996", country: "GA" }),
        ).toBe("060 35 79 96");
    });

    it("keeps the digits of a rule with groups of several lengths", () => {
        expect(
            formatPartialPhoneNumber({ text: "0812345678", country: "ID" }),
        ).toBe("0812-345-678");
    });

    it("groups an international number once the calling code is complete", () => {
        expect(type("+44207")).toEqual([
            "+",
            "+4",
            "+44",
            "+44 2",
            "+44 20",
            "+44 20 7",
        ]);
        expect(formatPartialPhoneNumber({ text: "+1 (416) 555" })).toBe(
            "+1 416 555",
        );
        expect(formatPartialPhoneNumber({ text: "+80012345" })).toBe(
            "+800 1234 5",
        );
    });

    it("writes a complete number as formatPhoneNumber does", () => {
        for (const text of [
            "+12015550123",
            "+442079460958",
            "+918123456789",
            "+4930123456",
            "+33123456789",
            "+80012345678",
        ]) {
            expect(formatPartialPhoneNumber({ text })).toBe(
                formatPhoneNumber({ text, format: "international" }),
            );
        }
    });

    it("reads its own output again, and other scripts", () => {
        expect(
            formatPartialPhoneNumber({ text: "(201) 555-01", country: "US" }),
        ).toBe("(201) 555-01");
        expect(
            formatPartialPhoneNumber({
                text: "\uff12\uff10\uff11abc555",
                country: "US",
            }),
        ).toBe("(201) 555");
    });

    it("leaves the digits ungrouped when no rule fits", () => {
        expect(formatPartialPhoneNumber({ text: "201555" })).toBe("201555");
        expect(
            formatPartialPhoneNumber({ text: "201555", country: "ZZ" }),
        ).toBe("201555");
        expect(
            formatPartialPhoneNumber({ text: "201555012345", country: "US" }),
        ).toBe("201555012345");
        expect(
            formatPartialPhoneNumber({ text: "1".repeat(40), country: "US" }),
        ).toBe("1".repeat(40));
        expect(formatPartialPhoneNumber({ text: "+999123" })).toBe("+999123");
        expect(formatPartialPhoneNumber({ text: "", country: "US" })).toBe("");
    });
});

describe("formatPartialPhoneNumber keeps the digits", () => {
    it("writes no digit of its own for an Argentine mobile", () => {
        const format = (text: string): string =>
            formatPartialPhoneNumber({ text, country: "AR" });
        expect(format("911").replace(/\D/g, "")).toBe("911");
        expect(format("91123456789")).toBe("9 11 2345-6789");
        expect(format("0111523456789")).toBe("011 15-2345-6789");
        expect(format("011152345")).toBe("011 15-2345");
        expect(type("0111523456789", "AR").at(-1)).toBe("011 15-2345-6789");
    });

    it("groups the bracketed trunk prefix of an international number", () => {
        expect(formatPartialPhoneNumber({ text: "+44 (0)20 7946 0958" })).toBe(
            "+44 (0)20 7946 0958",
        );
    });

    it("leaves a bracket open while the text has not closed it", () => {
        const format = (text: string): string =>
            formatPartialPhoneNumber({ text, country: "US" });
        expect(format("(201")).toBe("(201");
        expect(format("(2015")).toBe("(201) 5");
        expect(format("201")).toBe("(201)");
    });

    const countries = listPhoneNumberCountries();

    /** Numbers of every start and length, the same on every run. */
    function sample(country: string): string[] {
        let seed = 7;
        const next = (limit: number): number => {
            seed = (seed * 48271) % 2147483647;

            return seed % limit;
        };
        const plan = phonePlanByCountry[country]!;
        const prefixes = ["", plan.np, plan.cc, `+${plan.cc}`, "0", "+"];

        return Array.from({ length: 60 }, (_, index) => {
            const digits = Array.from({ length: 1 + next(16) }, () => next(10));
            const inside = index % 4 === 0 ? "11152" : "";

            return (
                prefixes[index % prefixes.length]! + inside + digits.join("")
            );
        });
    }

    it("has the typed digits, pasted and key by key, in every country", () => {
        const wrong: string[] = [];
        for (const country of countries) {
            for (const typed of sample(country)) {
                const pasted = formatPartialPhoneNumber({
                    text: typed,
                    country,
                });
                let field = "";
                for (const key of typed) {
                    field = formatPartialPhoneNumber({
                        text: field + key,
                        country,
                    });
                }
                for (const result of [pasted, field]) {
                    if (result.replace(/[^\d+]/g, "") !== typed) {
                        wrong.push(`${country} ${typed} ${result}`);
                    }
                }
            }
        }
        expect(wrong.slice(0, 5)).toEqual([]);
    });

    it("never undoes a delete, in every country", () => {
        const stuck: string[] = [];
        for (const country of countries) {
            for (const typed of sample(country)) {
                let field = formatPartialPhoneNumber({ text: typed, country });
                while (field !== "") {
                    const next = formatPartialPhoneNumber({
                        text: field.slice(0, -1),
                        country,
                    });
                    if (next === field) {
                        stuck.push(`${country} ${field}`);
                        break;
                    }
                    field = next;
                }
            }
        }
        expect(stuck.slice(0, 5)).toEqual([]);
    });

    it("writes a whole valid number as formatPhoneNumber does", () => {
        const wrong: string[] = [];
        for (const country of countries) {
            let checked = 0;
            const lengths = phonePlanByCountry[country]!.lengths;
            for (let seed = 1; seed < 400 && checked < 10; seed += 1) {
                const length = lengths[seed % lengths.length]!;
                const digits = String((seed * 2654435761) % 1e9)
                    .padStart(9, "0")
                    .repeat(3)
                    .slice(0, length);
                const e164 = formatPhoneNumber({
                    text: digits,
                    country,
                    format: "e164",
                });
                if (e164 === undefined) continue;
                checked += 1;
                for (const format of ["national", "international"] as const) {
                    const written = formatPhoneNumber({
                        text: e164,
                        format,
                    })!;
                    const result = formatPartialPhoneNumber({
                        text: written,
                        country,
                    });
                    if (result !== written) {
                        wrong.push(`${country} ${written} ${result}`);
                    }
                }
            }
        }
        expect(wrong.slice(0, 5)).toEqual([]);
    });
});
