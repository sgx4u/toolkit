import { describe, expect, it } from "vitest";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { toExcelSerialDate } from "../index.js";

const utc = { timeZone: "UTC" };

describe("toExcelSerialDate", () => {
    it("uses the 1900 system by default and never returns 60", () => {
        expect(
            toExcelSerialDate({ date: "1900-01-01T00:00:00Z", ...utc }),
        ).toBe(1);
        expect(
            toExcelSerialDate({ date: "1900-01-01T12:00:00Z", ...utc }),
        ).toBe(1.5);
        expect(
            toExcelSerialDate({ date: "1900-02-28T00:00:00Z", ...utc }),
        ).toBe(59);
        expect(
            toExcelSerialDate({ date: "1900-03-01T00:00:00Z", ...utc }),
        ).toBe(61);
        expect(
            toExcelSerialDate({ date: "2024-02-28T00:00:00Z", ...utc }),
        ).toBe(45_350);
        expect(
            toExcelSerialDate({ date: "2024-02-29T00:00:00Z", ...utc }),
        ).toBe(45_351);
        expect(
            toExcelSerialDate({ date: "2024-02-29T12:00:00Z", ...utc }),
        ).toBe(45_351.5);
        expect(
            toExcelSerialDate({ date: "2024-03-01T00:00:00Z", ...utc }),
        ).toBe(45_352);
        expect(
            toExcelSerialDate({ date: "9999-12-31T00:00:00Z", ...utc }),
        ).toBe(2_958_465);

        const aroundTheFictionalDay = [
            "1900-02-27T00:00:00Z",
            "1900-02-28T00:00:00Z",
            "1900-03-01T00:00:00Z",
            "1900-03-02T00:00:00Z",
            "2024-02-29T00:00:00Z",
        ].map((date) => toExcelSerialDate({ date: date, ...utc }));
        expect(aroundTheFictionalDay).not.toContain(60);
        const march = toExcelSerialDate({
            date: "1900-03-01T00:00:00Z",
            ...utc,
        });
        const february = toExcelSerialDate({
            date: "1900-02-28T00:00:00Z",
            ...utc,
        });
        expect(march).toBeDefined();
        expect(february).toBeDefined();
        expect(march! - february!).toBe(2);
    });

    it("uses the 1904 system when asked and returns undefined for dates before the epoch", () => {
        expect(
            toExcelSerialDate({
                date: "1904-01-01T00:00:00Z",
                ...utc,
                dateSystem: 1904,
            }),
        ).toBe(0);
        expect(
            toExcelSerialDate({
                date: "1904-01-02T00:00:00Z",
                ...utc,
                dateSystem: 1904,
            }),
        ).toBe(1);
        expect(
            toExcelSerialDate({
                date: "1904-02-29T00:00:00Z",
                ...utc,
                dateSystem: 1904,
            }),
        ).toBe(59);
        expect(
            toExcelSerialDate({
                date: "1904-03-01T00:00:00Z",
                ...utc,
                dateSystem: 1904,
            }),
        ).toBe(60);
        expect(
            toExcelSerialDate({ date: "1899-12-31T00:00:00Z", ...utc }),
        ).toBeUndefined();
        expect(
            toExcelSerialDate({
                date: "1903-12-31T00:00:00Z",
                ...utc,
                dateSystem: 1904,
            }),
        ).toBeUndefined();
        expect(() =>
            toExcelSerialDate({
                date: "2024-02-29T00:00:00Z",
                ...utc,
                dateSystem: 1899 as 1900,
            }),
        ).toThrow(RangeError);
    });

    it("uses the calendar day and time of day in the time zone", () => {
        const newYork = { timeZone: "America/New_York" };
        const dayFraction = (hour: number, minute = 0): number =>
            ((hour * 60 + minute) * 60 * 1000) / MILLISECONDS_PER_DAY;

        expect(
            toExcelSerialDate({ date: "2024-01-15T05:00:00Z", ...newYork }),
        ).toBe(45_306);
        expect(
            toExcelSerialDate({ date: "2024-01-15T04:00:00Z", ...newYork }),
        ).toBe(45_305 + dayFraction(23));
        expect(
            toExcelSerialDate({ date: "2024-07-15T04:00:00Z", ...newYork }),
        ).toBe(45_488);
        expect(
            toExcelSerialDate({ date: "2024-07-15T04:00:00Z", ...utc }),
        ).toBe(45_488 + dayFraction(4));
        expect(
            toExcelSerialDate({ date: "2024-03-10T06:30:00Z", ...newYork }),
        ).toBe(45_361 + dayFraction(1, 30));
        expect(
            toExcelSerialDate({ date: "2024-03-10T07:30:00Z", ...newYork }),
        ).toBe(45_361 + dayFraction(3, 30));
        expect(
            toExcelSerialDate({ date: "1900-01-01T05:00:00Z", ...newYork }),
        ).toBe(1);
        expect(
            toExcelSerialDate({ date: "1900-01-01T04:59:00Z", ...newYork }),
        ).toBeUndefined();
        expect(
            toExcelSerialDate({
                date: "2024-02-29T18:30:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(45_352);
    });

    it("returns undefined when the date is invalid", () => {
        expect(
            toExcelSerialDate({ date: "2024-02-30", ...utc }),
        ).toBeUndefined();
        expect(
            toExcelSerialDate({ date: new Date(Number.NaN), ...utc }),
        ).toBeUndefined();
        expect(
            toExcelSerialDate({ date: null as unknown as string, ...utc }),
        ).toBeUndefined();
        expect(() =>
            toExcelSerialDate({
                date: "2024-02-29T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toThrow(RangeError);
    });
});
