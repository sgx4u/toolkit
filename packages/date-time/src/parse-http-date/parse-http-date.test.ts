import { describe, expect, it, vi } from "vitest";
import { parseHttpDate } from "../index.js";

const longWeekdays = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
] as const;

describe("parseHttpDate", () => {
    it("parses IMF-fixdate, including leap day and the year bounds", () => {
        expect(
            parseHttpDate("Thu, 26 Nov 2026 22:00:00 GMT")?.toISOString(),
        ).toBe("2026-11-26T22:00:00.000Z");
        expect(
            parseHttpDate("Thu, 29 Feb 2024 00:00:00 GMT")?.toISOString(),
        ).toBe("2024-02-29T00:00:00.000Z");
        expect(
            parseHttpDate("Sat, 01 Jan 0000 00:00:00 GMT")?.toISOString(),
        ).toBe("0000-01-01T00:00:00.000Z");
        expect(
            parseHttpDate("Fri, 31 Dec 9999 23:59:59 GMT")?.toISOString(),
        ).toBe("9999-12-31T23:59:59.000Z");
        expect(
            parseHttpDate("Thu, 01 Jan 1970 00:00:00 GMT")?.toISOString(),
        ).toBe("1970-01-01T00:00:00.000Z");
    });

    it("parses RFC 850 and asctime", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-06-15T00:00:00Z"));
        try {
            expect(
                parseHttpDate(
                    "Wednesday, 01-Jan-70 00:00:00 GMT",
                )?.toISOString(),
            ).toBe("2070-01-01T00:00:00.000Z");
            expect(
                parseHttpDate(
                    "Thursday, 26-Nov-76 00:00:00 GMT",
                )?.toISOString(),
            ).toBe("2076-11-26T00:00:00.000Z");
            expect(
                parseHttpDate(
                    "Saturday, 01-Jan-77 00:00:00 GMT",
                )?.toISOString(),
            ).toBe("1977-01-01T00:00:00.000Z");
            expect(
                parseHttpDate(
                    "Thursday, 26-Nov-26 00:00:00 GMT",
                )?.toISOString(),
            ).toBe("2026-11-26T00:00:00.000Z");

            expect(
                parseHttpDate("Thu Nov 26 22:00:00 2026")?.toISOString(),
            ).toBe("2026-11-26T22:00:00.000Z");
            expect(
                parseHttpDate("Thu Nov  5 00:00:00 2026")?.toISOString(),
            ).toBe("2026-11-05T00:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns undefined for text that does not match", () => {
        const rejected = [
            "",
            "   ",
            "Fri, 26 Nov 2026 22:00:00 GMT",
            "Thu, 30 Feb 2024 00:00:00 GMT",
            "Thu, 31 Apr 2026 00:00:00 GMT",
            "thu, 26 Nov 2026 22:00:00 GMT",
            "Thu, 26 Nov 2026 24:00:00 GMT",
            "Thu, 26 Nov 2026 22:00:00 UTC",
            "Friday, 26-Nov-26 22:00:00 GMT",
            "Thu Nov 26 22:00:00 2026 ",
            "not a date",
        ];

        for (const value of rejected) {
            expect(parseHttpDate(value)).toBeUndefined();
        }
    });

    it("throws TypeError when the text is not a string", () => {
        expect(() => parseHttpDate(undefined as unknown as string)).toThrow(
            TypeError,
        );
        expect(() => parseHttpDate(0 as unknown as string)).toThrow(
            'parseHttpDate: expected "value" to be a string, but received 0.',
        );
    });
});

describe("parseHttpDate two-digit years far in the future", () => {
    it("reads a low two-digit year as the previous century when it would be over fifty years ahead", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("1960-01-01T00:00:00Z"));
        try {
            const instant = new Date(Date.UTC(1949, 10, 6, 8, 49, 37));
            const weekday = longWeekdays[instant.getUTCDay()];
            expect(
                parseHttpDate(
                    `${weekday}, 06-Nov-49 08:49:37 GMT`,
                )?.toISOString(),
            ).toBe("1949-11-06T08:49:37.000Z");
        } finally {
            vi.useRealTimers();
        }
    });
});

describe("parseHttpDate two-digit years follow RFC 9110", () => {
    const read = (value: string, now: string) => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(now));
        try {
            return parseHttpDate(value)?.toISOString();
        } finally {
            vi.useRealTimers();
        }
    };

    it("keeps a year that is not more than 50 years ahead", () => {
        expect(
            read("Wednesday, 01-Jan-70 00:00:00 GMT", "2026-06-15T00:00:00Z"),
        ).toBe("2070-01-01T00:00:00.000Z");
        expect(
            read("Thursday, 26-Nov-76 00:00:00 GMT", "2026-06-15T00:00:00Z"),
        ).toBe("2076-11-26T00:00:00.000Z");
    });

    it("moves a year that is more than 50 years ahead to the century before", () => {
        expect(
            read("Saturday, 01-Jan-77 00:00:00 GMT", "2026-06-15T00:00:00Z"),
        ).toBe("1977-01-01T00:00:00.000Z");
        expect(
            read("Sunday, 06-Nov-94 08:49:37 GMT", "2026-06-15T00:00:00Z"),
        ).toBe("1994-11-06T08:49:37.000Z");
    });

    it("follows the century of the clock", () => {
        expect(
            read("Saturday, 06-Nov-94 08:49:37 GMT", "2099-06-15T00:00:00Z"),
        ).toBe("2094-11-06T08:49:37.000Z");
        expect(
            read("Friday, 01-Jan-00 00:00:00 GMT", "2099-06-15T00:00:00Z"),
        ).toBe("2100-01-01T00:00:00.000Z");
    });

    it("rejects a day that is not two digits in RFC 850", () => {
        expect(
            read("Sunday, 6-Nov-94 08:49:37 GMT", "2026-06-15T00:00:00Z"),
        ).toBeUndefined();
        expect(
            read("Sunday, 00-Nov-94 08:49:37 GMT", "2026-06-15T00:00:00Z"),
        ).toBeUndefined();
    });
});
