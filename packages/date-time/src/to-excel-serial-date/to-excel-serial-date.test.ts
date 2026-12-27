import { describe, expect, it } from "vitest";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { toExcelSerialDate } from "./to-excel-serial-date.js";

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
            toExcelSerialDate({ date: "1900-03-01T00:00:00Z", ...utc }),
        ).toBe(61);
        expect(toExcelSerialDate("1900-03-01T00:00:00Z")).toBe(
            toExcelSerialDate({
                date: "1900-03-01T00:00:00Z",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("uses the 1904 system and returns undefined before the epoch", () => {
        expect(
            toExcelSerialDate({
                date: "1904-01-01T00:00:00Z",
                ...utc,
                dateSystem: 1904,
            }),
        ).toBe(0);
        expect(
            toExcelSerialDate({ date: "1899-12-31T00:00:00Z", ...utc }),
        ).toBeUndefined();
    });

    it("uses the calendar day and time of day in the time zone", () => {
        const newYork = { timeZone: "America/New_York" };
        const dayFraction = (hour: number, minute = 0): number =>
            ((hour * 60 + minute) * 60 * 1000) / MILLISECONDS_PER_DAY;
        expect(
            toExcelSerialDate({ date: "2024-01-15T05:00:00Z", ...newYork }),
        ).toBe(45_306);
        expect(
            toExcelSerialDate({ date: "2024-03-10T06:30:00Z", ...newYork }),
        ).toBe(45_361 + dayFraction(1, 30));
        expect(
            toExcelSerialDate({ date: "2024-03-10T07:30:00Z", ...newYork }),
        ).toBe(45_361 + dayFraction(3, 30));
    });

    it("returns undefined when the date or zone is invalid", () => {
        expect(
            toExcelSerialDate({ date: "2024-02-30", ...utc }),
        ).toBeUndefined();
        expect(
            toExcelSerialDate({
                date: "2024-02-29T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object or a Date", () => {
        const date = new Date("1900-03-01T00:00:00Z");
        const time = date.getTime();
        const input = Object.freeze({ date, timeZone: "UTC" });
        expect(toExcelSerialDate(input)).toBe(61);
        expect(date.getTime()).toBe(time);
    });
});
