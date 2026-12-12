import { describe, expect, it } from "vitest";
import { getDateParts, parseISODate } from "../index.js";

describe("parseISODate", () => {
    it("reads midnight in the requested zone", () => {
        expect(
            parseISODate({
                value: "2026-11-26",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseISODate({
                value: "2026-11-26",
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-11-25T18:30:00.000Z");
        expect(
            parseISODate({
                value: "2024-01-15",
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-01-15T05:00:00.000Z");
        expect(
            parseISODate({
                value: "2024-07-15",
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-07-15T04:00:00.000Z");
        expect(
            parseISODate({
                value: "2024-09-08",
                timeZone: "America/Santiago",
            })?.toISOString(),
        ).toBe("2024-09-08T04:00:00.000Z");
    });

    it("accepts leap day and the year bounds, and rejects impossible days", () => {
        expect(
            parseISODate({
                value: "2024-02-29",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2024-02-29T00:00:00.000Z");
        expect(
            parseISODate({ value: "2023-02-29", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseISODate({ value: "1900-02-29", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseISODate({ value: "2024-02-30", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseISODate({ value: "2024-04-31", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseISODate({
                value: "2026-01-31",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-01-31T00:00:00.000Z");
        expect(
            parseISODate({
                value: "0000-02-29",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("0000-02-29T00:00:00.000Z");
        expect(
            parseISODate({
                value: "9999-12-31",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("9999-12-31T00:00:00.000Z");
        expect(
            parseISODate({ value: "0000-02-30", timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("returns undefined for text that is not a calendar date", () => {
        const rejected = [
            "",
            "2026-11-26 ",
            " 2026-11-26",
            "2026-11-26T00:00:00Z",
            "20261126",
            "2026-1-26",
            "not a date",
        ];

        for (const value of rejected) {
            expect(parseISODate({ value, timeZone: "UTC" })).toBeUndefined();
        }
    });

    it("uses the system zone when timeZone is omitted", () => {
        const parsed = parseISODate({ value: "2026-11-26" });
        const parts = getDateParts({ date: parsed ?? new Date(Number.NaN) });

        expect(parsed).toBeInstanceOf(Date);
        expect(parts).toBeDefined();
        if (parts === undefined) {
            throw new Error("expected date parts");
        }
        expect(parts.year).toBe(2026);
        expect(parts.month).toBe(11);
        expect(parts.day).toBe(26);
        expect(parts.hour).toBe(0);
        expect(parts.minute).toBe(0);
        expect(parts.second).toBe(0);
    });

    it("throws when the text is not a string or the zone is unusable", () => {
        expect(() =>
            parseISODate({ value: 20261126 as unknown as string }),
        ).toThrow(TypeError);
        expect(() =>
            parseISODate({ value: null as unknown as string }),
        ).toThrow(
            'parseISODate: expected "value" to be a string, but received null.',
        );
        expect(() =>
            parseISODate({ value: "2026-11-26", timeZone: "Mars/Base" }),
        ).toThrow(RangeError);
    });
});

describe("parseISODate options and expanded years", () => {
    it("reports a bad zone even when the text does not match", () => {
        expect(() =>
            parseISODate({ value: "nope", timeZone: "Mars/Base" }),
        ).toThrow(RangeError);
    });

    it("reads an expanded year", () => {
        expect(
            parseISODate({
                value: "+012345-06-07",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("+012345-06-07T00:00:00.000Z");
        expect(
            parseISODate({
                value: "-000001-06-07",
                timeZone: "UTC",
            })?.getUTCFullYear(),
        ).toBe(-1);
        expect(
            parseISODate({ value: "-000000-06-07", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseISODate({ value: "12345-06-07", timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("returns undefined for a day outside the Date range", () => {
        expect(
            parseISODate({ value: "+275760-09-14", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseISODate({
                value: "+275760-09-13",
                timeZone: "America/New_York",
            }),
        ).toBeUndefined();
    });
});
