import { describe, expect, it, vi } from "vitest";
import { getAgeAsDuration } from "./get-age-as-duration.js";

describe("getAgeAsDuration", () => {
    it("matches every documented example", () => {
        expect(
            getAgeAsDuration({
                birthDate: "2020-01-31",
                now: "2021-03-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ years: 1, months: 1, days: 1 });
        expect(
            getAgeAsDuration({
                birthDate: "2020-01-31",
                now: "2020-01-31T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({});
        expect(
            getAgeAsDuration({
                birthDate: "2000-02-29",
                now: "2021-02-28T00:00:00Z",
                timeZone: "UTC",
                leapDayBirthdayInCommonYears: "february-28",
            }),
        ).toEqual({ years: 21 });
    });

    it("counts years, months, and days and omits zero fields", () => {
        expect(
            getAgeAsDuration({
                birthDate: "2019-12-31",
                now: "2020-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ days: 1 });
        expect(
            getAgeAsDuration({
                birthDate: "2020-06-15T15:00:00Z",
                now: "2020-06-15T18:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({});
        expect(
            getAgeAsDuration({
                birthDate: "2000-02-29",
                now: "2021-03-14T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ years: 21, days: 13 });
        expect(getAgeAsDuration("2020-01-31")).toEqual(
            getAgeAsDuration({
                birthDate: "2020-01-31",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("reaches a leap-day birthday on March 1 unless the policy says February 28", () => {
        expect(
            getAgeAsDuration({
                birthDate: "2000-02-29",
                now: "2021-03-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ years: 21 });
        expect(
            getAgeAsDuration({
                birthDate: "2000-02-29",
                now: "2021-02-28T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ years: 20, months: 11, days: 30 });
        expect(
            getAgeAsDuration({
                birthDate: "2000-02-29",
                now: "2021-02-28T12:00:00Z",
                timeZone: "UTC",
                leapDayBirthdayInCommonYears: "february-28",
            }),
        ).toEqual({ years: 21 });
        expect(
            getAgeAsDuration({
                birthDate: "2024-01-31",
                now: "2024-02-29T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ months: 1 });
    });

    it("uses the calendar day in the zone, including a daylight-saving midnight", () => {
        expect(
            getAgeAsDuration({
                birthDate: "2000-02-29",
                now: "2021-02-28T18:29:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toEqual({ years: 20, months: 11, days: 30 });
        expect(
            getAgeAsDuration({
                birthDate: "2000-02-29",
                now: "2021-02-28T18:30:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toEqual({ years: 21 });
        expect(
            getAgeAsDuration({
                birthDate: "2025-03-09T05:00:00Z",
                now: "2026-03-09T04:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toEqual({ years: 1 });
    });

    it("counts months from the birth day, not from a clamped one", () => {
        expect(
            getAgeAsDuration({
                birthDate: "2025-01-31",
                now: "2025-03-30T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ months: 1, days: 30 });
        expect(
            getAgeAsDuration({
                birthDate: "2025-01-31",
                now: "2025-03-31T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ months: 2 });
    });

    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2021-03-01T00:00:00Z"));
        try {
            expect(
                getAgeAsDuration({
                    birthDate: "2020-01-31",
                    timeZone: "UTC",
                }),
            ).toEqual({ years: 1, months: 1, days: 1 });
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns undefined when the inputs are not usable", () => {
        expect(
            getAgeAsDuration({
                birthDate: "2026-01-02T00:00:00Z",
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(getAgeAsDuration("nope")).toBeUndefined();
        expect(
            getAgeAsDuration({
                birthDate: "2000-01-01",
                now: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getAgeAsDuration({
                birthDate: "2000-01-01",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen date or arguments object", () => {
        const birthDate = Object.freeze(new Date("2020-01-31T00:00:00Z"));
        const time = birthDate.getTime();
        const input = Object.freeze({
            birthDate,
            now: "2021-03-01T00:00:00Z",
            timeZone: "UTC",
        });

        expect(getAgeAsDuration(input)).toEqual({
            years: 1,
            months: 1,
            days: 1,
        });
        expect(birthDate.getTime()).toBe(time);
    });
});
