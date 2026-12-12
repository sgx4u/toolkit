import { describe, expect, it } from "vitest";
import { formatIsoDateTime, parseIsoDateTime } from "../index.js";

describe("formatIsoDateTime", () => {
    it("writes milliseconds and uses Z only for UTC", () => {
        expect(
            formatIsoDateTime({
                date: "2024-02-29T00:00:00.000Z",
                timeZone: "UTC",
            }),
        ).toBe("2024-02-29T00:00:00.000Z");
        expect(
            formatIsoDateTime({
                date: "2024-02-29T00:00:00.000Z",
                timeZone: "UTC",
                precision: "millisecond",
                includeTimeZoneName: false,
            }),
        ).toBe("2024-02-29T00:00:00.000Z");
        expect(
            formatIsoDateTime({
                date: "2026-11-25T22:00:00.000Z",
                timeZone: "UTC",
                includeTimeZoneName: true,
            }),
        ).toBe("2026-11-25T22:00:00.000Z[UTC]");
    });

    it("writes the India offset for leap-day midnight and the next year", () => {
        expect(
            formatIsoDateTime({
                date: "2024-02-28T18:30:00.000Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("2024-02-29T00:00:00.000+05:30");
        expect(
            formatIsoDateTime({
                date: "2024-12-31T22:00:00.000Z",
                timeZone: "Asia/Kolkata",
                precision: "minute",
            }),
        ).toBe("2025-01-01T03:30+05:30");
        expect(
            formatIsoDateTime({
                date: "2026-11-25T22:00:00.000Z",
                timeZone: "Asia/Kolkata",
                precision: "second",
            }),
        ).toBe("2026-11-26T03:30:00+05:30");
    });

    it("shows the spring-forward jump and both fall-back offsets", () => {
        expect(
            formatIsoDateTime({
                date: "2024-03-10T06:30:00.000Z",
                timeZone: "America/New_York",
                precision: "minute",
            }),
        ).toBe("2024-03-10T01:30-05:00");
        expect(
            formatIsoDateTime({
                date: "2024-03-10T07:30:00.000Z",
                timeZone: "America/New_York",
                precision: "minute",
                includeTimeZoneName: true,
            }),
        ).toBe("2024-03-10T03:30-04:00[America/New_York]");
        expect(
            formatIsoDateTime({
                date: "2024-11-03T05:30:00.000Z",
                timeZone: "America/New_York",
            }),
        ).toBe("2024-11-03T01:30:00.000-04:00");
        expect(
            formatIsoDateTime({
                date: "2024-11-03T06:30:00.000Z",
                timeZone: "America/New_York",
            }),
        ).toBe("2024-11-03T01:30:00.000-05:00");
    });

    it("rejects an unknown precision and a date that does not parse", () => {
        expect(() =>
            formatIsoDateTime({
                date: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                precision: "hour" as "minute",
            }),
        ).toThrow(RangeError);
        expect(() =>
            formatIsoDateTime({
                date: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                precision: "hour" as "minute",
            }),
        ).toThrow(
            'formatIsoDateTime: expected "precision" to be "minute", "second", or "millisecond", but received "hour".',
        );
        expect(
            formatIsoDateTime({ date: "nope", timeZone: "UTC" }),
        ).toBeUndefined();
    });
});

describe("formatIsoDateTime offsets with seconds and expanded years", () => {
    it("writes the seconds of an offset so the text names the same instant", () => {
        expect(
            formatIsoDateTime({
                date: "1900-01-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("1900-01-01T05:21:10.000+05:21:10");
        expect(
            formatIsoDateTime({
                date: "1900-01-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
                precision: "minute",
            }),
        ).toBe("1900-01-01T05:21+05:21:10");
    });

    it("writes a year outside 0 through 9999 as an expanded year", () => {
        expect(
            formatIsoDateTime({
                date: new Date(Date.UTC(12345, 0, 1)),
                timeZone: "UTC",
            }),
        ).toBe("+012345-01-01T00:00:00.000Z");
        expect(
            formatIsoDateTime({
                date: new Date(Date.UTC(0, 0, 1)).setUTCFullYear(-1),
                timeZone: "UTC",
            }),
        ).toBe("-000001-01-01T00:00:00.000Z");
    });
});

describe("formatIsoDateTime at the limits of the Date range", () => {
    it.each([
        {
            timeZone: "Asia/Kolkata",
            date: 8.64e15,
            expected: "+275760-09-13T05:30:00.000+05:30",
        },
        {
            timeZone: "Asia/Kolkata",
            date: -8.64e15,
            expected: "-271821-04-20T05:53:28.000+05:53:28",
        },
        {
            timeZone: "+05:30",
            date: 8.64e15,
            expected: "+275760-09-13T05:30:00.000+05:30",
        },
        {
            timeZone: "+05:30",
            date: -8.64e15,
            expected: "-271821-04-20T05:30:00.000+05:30",
        },
    ])("writes readable text for $date in $timeZone", (testCase) => {
        const { date, timeZone, expected } = testCase;
        const text = formatIsoDateTime({ date, timeZone });

        expect(text).toBe(expected);
        expect(parseIsoDateTime({ value: text as string })?.getTime()).toBe(
            date,
        );
    });
});
