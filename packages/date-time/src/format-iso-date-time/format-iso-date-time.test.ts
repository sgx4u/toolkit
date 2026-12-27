import { describe, expect, it } from "vitest";
import { formatIsoDateTime } from "./format-iso-date-time.js";
import { parseIsoDateTime } from "../parse-iso-date-time/parse-iso-date-time.js";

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
                date: "2026-11-25T22:00:00.000Z",
                timeZone: "UTC",
                includeTimeZoneName: true,
            }),
        ).toBe("2026-11-25T22:00:00.000Z[UTC]");
        expect(
            formatIsoDateTime({
                date: "2026-11-25T22:00:00.000Z",
                timeZone: "Asia/Kolkata",
                precision: "minute",
            }),
        ).toBe("2026-11-26T03:30+05:30");
        expect(
            formatIsoDateTime({
                date: "2024-02-28T18:30:00.000Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("2024-02-29T00:00:00.000+05:30");
        expect(
            formatIsoDateTime({
                date: "2024-03-10T06:30:00.000Z",
                timeZone: "America/New_York",
                precision: "minute",
            }),
        ).toBe("2024-03-10T01:30-05:00");
        expect(formatIsoDateTime("2024-02-29T00:00:00.000Z")).toBe(
            formatIsoDateTime({
                date: "2024-02-29T00:00:00.000Z",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("writes the seconds of an offset and expanded years", () => {
        expect(
            formatIsoDateTime({
                date: "1900-01-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("1900-01-01T05:21:10.000+05:21:10");
        expect(
            formatIsoDateTime({
                date: new Date(Date.UTC(12345, 0, 1)),
                timeZone: "UTC",
            }),
        ).toBe("+012345-01-01T00:00:00.000Z");
    });

    it("writes readable text at the limits of the Date range", () => {
        const text = formatIsoDateTime({
            date: 8.64e15,
            timeZone: "Asia/Kolkata",
        });
        expect(text).toBe("+275760-09-13T05:30:00.000+05:30");
        expect(parseIsoDateTime({ value: text as string })?.getTime()).toBe(
            8.64e15,
        );
    });

    it("does not mutate a frozen arguments object or a Date", () => {
        const date = new Date("2026-11-26T00:00:00Z");
        const time = date.getTime();
        const input = Object.freeze({ date, timeZone: "UTC" });
        expect(formatIsoDateTime(input)).toBe("2026-11-26T00:00:00.000Z");
        expect(date.getTime()).toBe(time);
    });
});

describe("formatIsoDateTime options", () => {
    const date = "2026-11-26T10:20:30.456Z";

    it("leaves out the milliseconds for the precision of a second", () => {
        expect(
            formatIsoDateTime({ date, timeZone: "UTC", precision: "second" }),
        ).toBe("2026-11-26T10:20:30Z");
    });

    it("names no zone for a fixed offset", () => {
        expect(
            formatIsoDateTime({
                date,
                timeZone: "+05:30",
                includeTimeZoneName: true,
            }),
        ).toBe("2026-11-26T15:50:30.456+05:30");
    });
});
