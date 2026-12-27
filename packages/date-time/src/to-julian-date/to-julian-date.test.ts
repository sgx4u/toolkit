import { describe, expect, it } from "vitest";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { toJulianDate } from "./to-julian-date.js";

describe("toJulianDate", () => {
    it("converts the Unix epoch and civil dates", () => {
        expect(toJulianDate(0)).toBe(2_440_587.5);
        expect(toJulianDate(86_400_000)).toBe(2_440_588.5);
        expect(toJulianDate("2000-01-01T12:00:00Z")).toBe(2_451_545);
        expect(toJulianDate("2024-02-29T00:00:00Z")).toBe(2_460_369.5);
        expect(toJulianDate(MILLISECONDS_PER_DAY)).toBe(2_440_588.5);
    });

    it("returns undefined when the date is not real", () => {
        expect(toJulianDate("2024-02-30")).toBeUndefined();
        expect(toJulianDate(new Date(Number.NaN))).toBeUndefined();
        expect(toJulianDate(Number.POSITIVE_INFINITY)).toBeUndefined();
    });

    it("does not mutate a Date", () => {
        const date = new Date(0);
        expect(toJulianDate(date)).toBe(2_440_587.5);
        expect(date.getTime()).toBe(0);
    });
});
