import { describe, expect, it, vi } from "vitest";
import { getAge } from "./get-age.js";

describe("getAge", () => {
    it("matches every documented example", () => {
        expect(
            getAge({
                birthDate: "2000-02-29",
                now: "2021-03-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(21);
        expect(
            getAge({
                birthDate: "2000-02-29",
                now: "2021-02-28T00:00:00Z",
                timeZone: "UTC",
                leapDayBirthdayInCommonYears: "february-28",
            }),
        ).toBe(21);
        expect(
            getAge({
                birthDate: "2000-06-15",
                now: "2026-06-14T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(25);
        expect(
            getAge({
                birthDate: "2000-06-15",
                now: "2026-06-15T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(26);
    });

    it("counts a leap-day birthday and a birth after now", () => {
        expect(
            getAge({
                birthDate: "2000-02-29",
                now: "2021-02-28T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(20);
        expect(
            getAge({
                birthDate: "2026-01-02T00:00:00Z",
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(getAge("2000-06-15")).toBe(
            getAge({
                birthDate: "2000-06-15",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
        try {
            expect(getAge({ birthDate: "2000-01-01", timeZone: "UTC" })).toBe(
                26,
            );
        } finally {
            vi.useRealTimers();
        }
    });

    it("subtracts a year when the birthday has not happened yet", () => {
        expect(
            getAge({
                birthDate: "2000-12-31",
                now: "2026-06-15T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(25);
    });

    it("returns undefined when the inputs are not usable", () => {
        expect(
            getAge({
                birthDate: "nope",
                now: "2026-06-15T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getAge({
                birthDate: "2000-01-01",
                now: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getAge({
                birthDate: "2000-01-01",
                now: "2026-06-15T12:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen date or arguments object", () => {
        const birthDate = Object.freeze(new Date("2000-06-15T00:00:00Z"));
        const time = birthDate.getTime();
        const input = Object.freeze({
            birthDate,
            now: "2026-06-15T00:00:00Z",
            timeZone: "UTC",
        });

        expect(getAge(input)).toBe(26);
        expect(birthDate.getTime()).toBe(time);
    });
});
