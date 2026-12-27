import { describe, expect, it, vi } from "vitest";
import { getNextAnniversary } from "./get-next-anniversary.js";

describe("getNextAnniversary", () => {
    it("matches every documented example", () => {
        expect(
            getNextAnniversary({
                date: "2000-02-29",
                now: "2021-03-01T12:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2021-03-01T00:00:00.000Z");
        expect(
            getNextAnniversary({
                date: "2000-02-29",
                now: "2021-03-01T12:00:00Z",
                timeZone: "UTC",
                includeToday: false,
            })?.toISOString(),
        ).toBe("2022-03-01T00:00:00.000Z");
        expect(
            getNextAnniversary({
                date: "2000-06-15",
                now: "2026-06-16T00:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2027-06-15T00:00:00.000Z");
    });

    it("returns the start of today when today is the anniversary", () => {
        expect(
            getNextAnniversary({
                date: "2000-06-15",
                now: "2026-06-15T18:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-06-15T00:00:00.000Z");
        expect(
            getNextAnniversary({
                date: "2000-06-15",
                now: "2026-06-15T00:00:00Z",
                timeZone: "UTC",
                includeToday: false,
            })?.toISOString(),
        ).toBe("2027-06-15T00:00:00.000Z");
        expect(
            getNextAnniversary({
                date: "1999-12-31",
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-31T00:00:00.000Z");
        expect(getNextAnniversary("2000-06-15")?.getTime()).toBe(
            getNextAnniversary({
                date: "2000-06-15",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            })?.getTime(),
        );
    });

    it("places a February 29 anniversary on March 1 or February 28", () => {
        expect(
            getNextAnniversary({
                date: "2000-02-29",
                now: "2021-02-28T12:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2021-03-01T00:00:00.000Z");
        expect(
            getNextAnniversary({
                date: "2000-02-29",
                now: "2021-02-28T12:00:00Z",
                timeZone: "UTC",
                leapDayBirthdayInCommonYears: "february-28",
            })?.toISOString(),
        ).toBe("2021-02-28T00:00:00.000Z");
        expect(
            getNextAnniversary({
                date: "2000-02-29",
                now: "2021-03-01T00:00:00Z",
                timeZone: "UTC",
                leapDayBirthdayInCommonYears: "february-28",
            })?.toISOString(),
        ).toBe("2022-02-28T00:00:00.000Z");
    });

    it("uses local midnight through the New York spring-forward and Kolkata offset", () => {
        expect(
            getNextAnniversary({
                date: "2000-03-08",
                now: "2026-03-08T06:30:00Z",
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-03-08T05:00:00.000Z");
        expect(
            getNextAnniversary({
                date: "2000-04-01",
                now: "2026-03-31T18:29:00Z",
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-03-31T18:30:00.000Z");
        expect(
            getNextAnniversary({
                date: "2000-04-01",
                now: "2026-03-31T18:30:00Z",
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-03-31T18:30:00.000Z");
    });

    it("returns undefined for a bad date, now, or zone", () => {
        expect(
            getNextAnniversary({
                date: "nope",
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextAnniversary({
                date: "2000-06-20",
                now: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextAnniversary({
                date: "2000-06-20",
                now: "2026-01-01T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
        try {
            expect(
                getNextAnniversary({
                    date: "2000-06-20",
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe("2026-06-20T00:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it("does not mutate a frozen date or arguments object", () => {
        const date = Object.freeze(new Date("2000-06-15T00:00:00Z"));
        const time = date.getTime();
        const input = Object.freeze({
            date,
            now: "2026-06-16T00:00:00Z",
            timeZone: "UTC",
        });

        expect(getNextAnniversary(input)?.toISOString()).toBe(
            "2027-06-15T00:00:00.000Z",
        );
        expect(date.getTime()).toBe(time);
    });

    it("moves to the next year when the zone skipped the day whole", () => {
        expect(
            getNextAnniversary({
                date: "2010-12-30",
                now: "2011-12-01T00:00:00Z",
                timeZone: "Pacific/Apia",
            })?.toISOString(),
        ).toBe("2012-12-29T10:00:00.000Z");
    });

    it.each([
        ["a later year", "2030-05-05", "2031-05-05T00:00:00.000Z"],
        ["later this year", "2026-09-01", "2027-09-01T00:00:00.000Z"],
        ["tomorrow", "2026-06-16", "2027-06-16T00:00:00.000Z"],
        ["a later leap day", "2028-02-29", "2029-03-01T00:00:00.000Z"],
        ["today", "2026-06-15", "2026-06-15T00:00:00.000Z"],
        ["yesterday", "2026-06-14", "2027-06-14T00:00:00.000Z"],
    ])("never comes before the event: %s", (_name, date, expected) => {
        expect(
            getNextAnniversary({
                date,
                now: "2026-06-15T12:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe(expected);
    });
});
