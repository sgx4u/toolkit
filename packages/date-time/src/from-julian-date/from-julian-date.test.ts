import { describe, expect, it } from "vitest";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { fromJulianDate } from "./from-julian-date.js";
import { toJulianDate } from "../to-julian-date/to-julian-date.js";

describe("fromJulianDate", () => {
    it("converts the Unix epoch and a fractional day", () => {
        expect(fromJulianDate(2_440_587.5)?.toISOString()).toBe(
            "1970-01-01T00:00:00.000Z",
        );
        expect(fromJulianDate(2_440_589)?.toISOString()).toBe(
            "1970-01-02T12:00:00.000Z",
        );
    });

    it("round-trips civil dates to the same millisecond", () => {
        const date = new Date("1961-04-14T03:24:52.508Z");
        expect(
            fromJulianDate(toJulianDate(date) as number)?.toISOString(),
        ).toBe("1961-04-14T03:24:52.508Z");
        expect(fromJulianDate(toJulianDate(-1_500) as number)?.getTime()).toBe(
            -1_500,
        );
    });

    it("rounds a Julian Date to the nearest millisecond", () => {
        expect(
            fromJulianDate(2_440_587.5 + 0.4 / MILLISECONDS_PER_DAY)?.getTime(),
        ).toBe(0);
        expect(
            fromJulianDate(2_440_587.5 + 0.6 / MILLISECONDS_PER_DAY)?.getTime(),
        ).toBe(1);
    });

    it("returns undefined when the value is not usable", () => {
        expect(fromJulianDate(Number.NaN)).toBeUndefined();
        expect(fromJulianDate(Number.POSITIVE_INFINITY)).toBeUndefined();
        expect(fromJulianDate(1e20)).toBeUndefined();
    });
});
