import { describe, expect, it } from "vitest";
import { parseRfc2822Date } from "../index.js";

describe("parseRfc2822Date", () => {
    it("parses a numeric offset, with the weekday and seconds optional", () => {
        expect(
            parseRfc2822Date("Thu, 26 Nov 2026 03:30:00 +0530")?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(parseRfc2822Date("26 Nov 2026 03:30 +0530")?.toISOString()).toBe(
            "2026-11-25T22:00:00.000Z",
        );
        expect(
            parseRfc2822Date("Thu, 26 Nov 2026 00:00:00 GMT")?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseRfc2822Date("  26 Nov 2026 00:00:00 +0000")?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseRfc2822Date("26 nov 2026 00:00:00 gmt")?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });

    it("accepts obsolete zones, two-digit years, leap day, and the year bounds", () => {
        expect(
            parseRfc2822Date("26 Nov 2026 12:00:00 EST")?.toISOString(),
        ).toBe("2026-11-26T17:00:00.000Z");
        expect(
            parseRfc2822Date("26 Nov 2026 12:00:00 PDT")?.toISOString(),
        ).toBe("2026-11-26T19:00:00.000Z");
        expect(parseRfc2822Date("26 Nov 2026 00:00:00 UT")?.toISOString()).toBe(
            "2026-11-26T00:00:00.000Z",
        );
        expect(parseRfc2822Date("26 Nov 99 00:00:00 GMT")?.toISOString()).toBe(
            "1999-11-26T00:00:00.000Z",
        );
        expect(parseRfc2822Date("01 Jan 00 00:00:00 GMT")?.toISOString()).toBe(
            "2000-01-01T00:00:00.000Z",
        );
        expect(
            parseRfc2822Date("29 Feb 2024 00:00:00 GMT")?.toISOString(),
        ).toBe("2024-02-29T00:00:00.000Z");
        expect(
            parseRfc2822Date("01 Jan 0000 00:00:00 +0000")?.toISOString(),
        ).toBe("0000-01-01T00:00:00.000Z");
        expect(
            parseRfc2822Date("31 Dec 9999 23:59:59 +0000")?.toISOString(),
        ).toBe("9999-12-31T23:59:59.000Z");
    });

    it("returns undefined for text that is not a real email date", () => {
        const rejected = [
            "",
            "not a date",
            "30 Feb 2024 00:00:00 GMT",
            "31 Apr 2026 00:00:00 GMT",
            "32 Nov 2026 00:00:00 GMT",
            "26 Nov 2026 24:00:00 GMT",
            "26 Nov 2026 00:00:00 +2400",
            "26 Nov 2026 00:00:00 +0060",
            "26 Nov 2026",
            "Thu, 26 Nov 2026 00:00:00 Z",
        ];

        for (const value of rejected) {
            expect(parseRfc2822Date(value)).toBeUndefined();
        }
    });

    it("throws TypeError when the text is not a string", () => {
        expect(() => parseRfc2822Date(undefined as unknown as string)).toThrow(
            TypeError,
        );
        expect(() => parseRfc2822Date(false as unknown as string)).toThrow(
            'parseRfc2822Date: expected "value" to be a string, but received false.',
        );
    });
});

describe("parseRfc2822Date negative offsets", () => {
    it("applies a negative numeric offset", () => {
        expect(
            parseRfc2822Date("Thu, 26 Nov 2026 03:30:00 -0500")?.toISOString(),
        ).toBe("2026-11-26T08:30:00.000Z");
    });
});

describe("parseRfc2822Date comments and weekdays", () => {
    it("ignores comments after the zone", () => {
        for (const value of [
            "Thu, 26 Nov 2026 03:30:00 +0530 (IST)",
            "Thu, 26 Nov 2026 03:30:00 +0530  (India Standard Time)",
            "Thu, 26 Nov 2026 03:30:00 +0530 (a) (b)",
        ]) {
            expect(parseRfc2822Date(value)?.toISOString()).toBe(
                "2026-11-25T22:00:00.000Z",
            );
        }
    });

    it("does not read a comment that is not closed", () => {
        expect(
            parseRfc2822Date("Thu, 26 Nov 2026 03:30:00 +0530 (IST"),
        ).toBeUndefined();
    });

    it("rejects a weekday that is not the day of the date", () => {
        expect(
            parseRfc2822Date("Fri, 26 Nov 2026 03:30:00 +0530"),
        ).toBeUndefined();
        expect(
            parseRfc2822Date("Thu, 26 Nov 2026 03:30:00 +0530")?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(
            parseRfc2822Date("thu, 26 NOV 2026 03:30:00 +0530")?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
    });

    it("keeps the weekday of the written day, not of the UTC day", () => {
        expect(
            parseRfc2822Date("Thu, 26 Nov 2026 00:30:00 +0530")?.toISOString(),
        ).toBe("2026-11-25T19:00:00.000Z");
    });
});
