import { describe, expect, it } from "vitest";
import { formatMessage, parseMessage } from "../index.js";
import type { MessageValueType } from "../index.js";

/** Formats in a locale, with the narrow and no-break spaces made plain. */
function format(
    message: string,
    values: Record<string, MessageValueType> = {},
    locale = "en",
): string {
    return formatMessage({
        message,
        locale,
        values,
        timeZone: "UTC",
    }).replace(/[\u202F\u00A0]/g, " ");
}

const files = "{n, plural, =0 {No files} one {# file} other {# files}}";
const offset =
    "{n, plural, offset:1 =1 {{name}} one {{name} and # other} other {{name} and # others}}";

describe("formatMessage", () => {
    it("picks the plural branch and writes # for the locale", () => {
        expect(format(files, { n: 0 })).toBe("No files");
        expect(format(files, { n: 1 })).toBe("1 file");
        expect(format(files, { n: 1234 })).toBe("1,234 files");
        expect(format(offset, { n: 3, name: "Ada" })).toBe("Ada and 2 others");
        expect(format(offset, { n: 1, name: "Ada" })).toBe("Ada");
    });

    it.each([
        ["pl", 1, "one"],
        ["pl", 2, "few"],
        ["pl", 5, "many"],
        ["pl", 22, "few"],
        ["ar", 0, "zero"],
        ["ar", 2, "two"],
        ["fr", 0, "one"],
        ["fr", 2, "other"],
        ["ja", 1, "other"],
    ])("uses the plural rules of %s for %d", (locale, n, category) => {
        const message =
            "{n, plural, zero {zero} one {one} two {two} few {few} many {many} other {other}}";

        expect(format(message, { n }, locale)).toBe(category);
    });

    it.each([
        [1, "1st"],
        [2, "2nd"],
        [3, "3rd"],
        [11, "11th"],
        [21, "21st"],
    ])("writes the ordinal of %d", (n, expected) => {
        expect(
            format(
                "{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}",
                { n },
            ),
        ).toBe(expected);
    });

    it("chooses by the text of a select value, through nesting", () => {
        const message =
            "{g, select, female {{n, plural, one {her file} other {her # files}}} true {yes} other {their files}}";

        expect(format(message, { g: "female", n: 2 })).toBe("her 2 files");
        expect(format(message, { g: true })).toBe("yes");
        expect(format(message, { g: "x" })).toBe("their files");
    });

    it("writes a plain value without grouping", () => {
        expect(
            format("{id} {year} {flag} {big}", {
                id: 1234567,
                year: 2026,
                flag: false,
                big: 10n ** 20n,
            }),
        ).toBe("1234567 2026 false 100000000000000000000");
    });

    it("writes numbers, dates and times", () => {
        const date = new Date(Date.UTC(2026, 0, 2, 15, 4, 5));

        expect(format("{d}", { d: date })).toBe("1/2/26, 3:04 PM");
        expect(format("{d, date} {d, time}", { d: date })).toBe(
            "Jan 2, 2026 3:04:05 PM",
        );
        expect(format("{d, date, ::yMMMMd}", { d: date.getTime() })).toBe(
            "January 2, 2026",
        );
        expect(format("{d, time, ::Hm}", { d: date })).toBe("15:04");
        expect(format("{n, number, percent}", { n: 0.25 })).toBe("25%");
        expect(format("{n, number, ::%x100}", { n: 0.25 })).toBe("25%");
        expect(format("{n, number, ::currency/EUR}", { n: 5 }, "de")).toBe(
            "5,00 €",
        );
        expect(format("{n, number, ::scale/0.5}", { n: 10n })).toBe("5");
    });

    it.each([
        ["percent scale/1 rounding-mode-ceiling precision-integer", 35, "35%"],
        ["percent scale/1 .00", 0.175, "0.18%"],
        ["percent scale/0.7 .000", 100, "70.000%"],
        ["scale/100 rounding-mode-floor precision-integer", 0.29, "29"],
        ["scale/100 rounding-mode-ceiling precision-integer", 0.07, "7"],
        ["scale/-100 rounding-mode-floor precision-integer", 0.07, "-7"],
        ["scale/100", -0, "-0"],
        ["scale/100", Number.POSITIVE_INFINITY, "∞"],
    ])("scales in decimal for %s", (skeleton, n, expected) => {
        expect(format(`{n, number, ::${skeleton}}`, { n })).toBe(expected);
    });

    it.each([
        ["percent scale/1", 25.5, "25.5%"],
        ["%x100", 0.004, "0.4%"],
        ["group-off", 3.14159, "3.14159"],
        ["scale/1", 0.0004, "0.0004"],
        ["sign-always", 0.0001, "+0.0001"],
        ["unit/kilometer", 0.0004, "0.0004 km"],
        ["group-off", 1.23456789, "1.234568"],
        ["compact-short", 1234.5678, "1.2K"],
        ["currency/USD", 1.23456, "$1.23"],
    ])("keeps the digits ICU keeps for %s of %d", (skeleton, n, expected) => {
        expect(format(`{n, number, ::${skeleton}}`, { n })).toBe(expected);
    });

    it("uses the time zone it is given", () => {
        expect(
            formatMessage({
                message: "{d, time, ::Hm}",
                locale: "en",
                values: { d: 0 },
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("05:30");
    });

    it("needs only the values of the chosen branch", () => {
        expect(format("{n, plural, =0 {none} other {{name}}}", { n: 0 })).toBe(
            "none",
        );
    });

    it("calls the handler of a tag with the text inside", () => {
        expect(
            formatMessage({
                message: "a <b>bold <i>{x}</i></b> <br/> c",
                locale: "en",
                values: { x: "word" },
                tags: {
                    b: (children) => `*${children}*`,
                    i: (children) => `_${children}_`,
                    br: (children) => `|${children}|`,
                },
            }),
        ).toBe("a *bold _word_* || c");
    });

    it("takes parsed nodes", () => {
        const parsed = parseMessage("Hi {name}");

        expect(parsed.success).toBe(true);
        if (parsed.success) {
            expect(format("Hi {name}", { name: "Ada" })).toBe(
                formatMessage({
                    message: parsed.nodes,
                    locale: "en",
                    values: { name: "Ada" },
                }),
            );
        }
    });

    it("reads own properties only", () => {
        const values = JSON.parse('{"__proto__": "own"}') as Record<
            string,
            string
        >;

        expect(format("{__proto__}", values)).toBe("own");
        expect(() => format("{constructor}")).toThrow(RangeError);
        expect(() => format("<constructor>x</constructor>")).toThrow(
            RangeError,
        );
        expect(() => formatMessage({ message: "{a}", locale: "en" })).toThrow(
            RangeError,
        );
    });

    it.each([
        ["{a", {}, /message must be a valid message.*index 0/],
        ["{a}", {}, /values\.a must be given, received undefined/],
        ["{a}", { a: null }, /values\.a must be given, received null/],
        ["{a, plural, other {}}", { a: "1" }, /must be a number, received "1"/],
        ["{a, number}", { a: true }, /must be a number/],
        ["{a, date}", { a: "2026-01-01" }, /valid Date or epoch/],
        ["{a, date}", { a: new Date("x") }, /valid Date or epoch/],
        ["{a}", { a: new Date("x") }, /valid Date or epoch/],
        ["{a, time}", { a: Number.NaN }, /valid Date or epoch/],
        ["<a>x</a>", {}, /tags\.a must be a function/],
    ])("throws for %j with %o", (message, values, error) => {
        expect(() => format(message, values)).toThrow(RangeError);
        expect(() => format(message, values)).toThrow(error);
    });

    it.each([
        ["{a}", { name: "Ada" }],
        ["{a}", ["x", "y"]],
        ["{a, select, other {x}}", {}],
    ])("throws for %j with the object %j", (message, value) => {
        const values = { a: value as unknown as string };
        expect(() => format(message, values)).toThrow(
            new RangeError(
                "formatMessage: values.a must be text, a number or a boolean, received an object",
            ),
        );
    });

    it("throws a RangeError for a number that is an object JSON cannot write", () => {
        const values = { a: { id: BigInt(1) } as unknown as number };
        expect(() => format("{a, number}", values)).toThrow(
            new RangeError(
                "formatMessage: values.a must be a number, received an object",
            ),
        );
    });

    it("throws for a bad locale or time zone, even when unused", () => {
        expect(() => format("x", {}, "en_US")).toThrow(/locale must be/);
        expect(() =>
            formatMessage({ message: "x", locale: "en", timeZone: "Mars/One" }),
        ).toThrow(/timeZone must be/);
    });

    it("formats an unknown locale as English", () => {
        expect(format(files, { n: 1234 }, "xx")).toBe("1,234 files");
    });

    it("keeps working past the size of its formatter cache", () => {
        for (let digits = 1; digits <= 250; digits++) {
            format("{n, number}", { n: 1 }, `en-x-a${digits}`);
        }

        expect(format("{n, number}", { n: 1000 })).toBe("1,000");
    });

    it.each([
        ["th", "jmmv", "19:38"],
        ["th", "yMMMdHmmv", "19:38"],
        ["fa", "hmmv", "۷:۳۸"],
        ["ps", "Kmmv", "۷:۳۸"],
    ])(
        "writes the minute beside a generic time zone in %s with %s",
        (locale, skeleton, time) => {
            const text = formatMessage({
                message: `{d, date, ::${skeleton}}`,
                locale,
                values: { d: new Date("2026-03-07T12:38:00Z") },
                timeZone: "Asia/Bangkok",
            });
            expect(text).toContain(time);
        },
    );
});
