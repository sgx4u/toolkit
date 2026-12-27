import { describe, expect, it } from "vitest";
import type { DateInputType } from "../types/date-input.type.js";
import { isValidDate } from "./is-valid-date.js";

/**
 * A Date-shaped object whose prototype is not this realm's Date.
 */
function otherRealmDate(timeValue: number): Date {
    const foreignDate = function foreignDate() {};
    foreignDate.prototype = Object.create(
        null,
        Object.getOwnPropertyDescriptors(Date.prototype),
    ) as object;

    return Reflect.construct(Date, [timeValue], foreignDate) as Date;
}

const maximumTimeValue = 8_640_000_000_000_000;

describe("isValidDate", () => {
    it("matches every example", () => {
        expect(isValidDate("2024-02-29T00:00:00+0530")).toBe(true);
        expect(isValidDate("2024-02-30")).toBe(false);
        expect(isValidDate(new Date(NaN))).toBe(false);
        expect(isValidDate(0)).toBe(true);
    });

    it("accepts a DateInputType and still rejects an invalid member", () => {
        const calendarDate: DateInputType = "2024-02-29";
        const timestamp: DateInputType = 0;
        const date: DateInputType = new Date(0);
        const invalidMember: DateInputType = "2024-02-30";

        expect(isValidDate(calendarDate)).toBe(true);
        expect(isValidDate(timestamp)).toBe(true);
        expect(isValidDate(date)).toBe(true);
        expect(isValidDate(invalidMember)).toBe(false);
    });

    it("reads any number of fractional digits", () => {
        expect(isValidDate("2026-01-01T00:00:00.123Z")).toBe(true);
        expect(isValidDate("2026-01-01T00:00:00.123456789Z")).toBe(true);
    });

    it("accepts a finite Date and rejects an Invalid Date", () => {
        expect(isValidDate(new Date(0))).toBe(true);
        expect(isValidDate(new Date(maximumTimeValue))).toBe(true);
        expect(isValidDate(new Date(-maximumTimeValue))).toBe(true);
        expect(isValidDate(new Date(Number.NaN))).toBe(false);
        expect(isValidDate(new Date(Number.POSITIVE_INFINITY))).toBe(false);
        expect(isValidDate(new Date(maximumTimeValue + 1))).toBe(false);
        expect(isValidDate(otherRealmDate(0))).toBe(true);
        expect(isValidDate(otherRealmDate(Number.NaN))).toBe(false);
    });

    it("accepts timestamps inside the Date range", () => {
        expect(isValidDate(-1)).toBe(true);
        expect(isValidDate(1.5)).toBe(true);
        expect(isValidDate(Number.NaN)).toBe(false);
        expect(isValidDate(Number.POSITIVE_INFINITY)).toBe(false);
        expect(isValidDate(maximumTimeValue + 1)).toBe(false);
    });

    it.each([
        "2024-02-29",
        "2024-02-29T00:00:00Z",
        "2024-02-29T00:00:00+05:30",
        "2024-02-29t00:00:00z",
    ])("accepts %s", (value) => {
        expect(isValidDate(value)).toBe(true);
    });

    it.each([
        "2023-02-29",
        "2024-02-29T00:00:00",
        "2024-02-29T24:00:00Z",
        "2024/02/29",
        "",
    ])("rejects %s", (value) => {
        expect(isValidDate(value)).toBe(false);
    });

    it("returns false for other values", () => {
        expect(isValidDate(null)).toBe(false);
        expect(isValidDate(undefined)).toBe(false);
        expect(isValidDate(true)).toBe(false);
        expect(isValidDate({})).toBe(false);
        expect(isValidDate([])).toBe(false);
        expect(isValidDate(10n)).toBe(false);
    });

    it("does not mutate a Date", () => {
        const date = new Date(0);
        expect(isValidDate(date)).toBe(true);
        expect(date.getTime()).toBe(0);
    });
});
