import { describe, expect, it } from "vitest";
import { addBusinessDays } from "./add-business-days.js";

describe("addBusinessDays", () => {
    it("skips the weekend and keeps the time of day", () => {
        expect(
            addBusinessDays({
                date: "2026-11-27T15:00:00Z",
                amount: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-30T15:00:00.000Z");
        expect(
            addBusinessDays({
                date: "2026-11-28T15:00:00Z",
                amount: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-30T15:00:00.000Z");
        expect(
            addBusinessDays({
                date: "2026-11-27T15:00:00Z",
                amount: 0,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T15:00:00.000Z");
    });

    it("moves backward over a weekend", () => {
        expect(
            addBusinessDays({
                date: "2026-11-30T12:00:00Z",
                amount: -1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T12:00:00.000Z");
    });

    it("returns undefined for a bad date, a non-integer amount, or no working day", () => {
        expect(
            addBusinessDays({
                date: "nope",
                amount: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessDays({
                date: "2026-11-27T15:00:00Z",
                amount: 1.5,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessDays({
                date: "2026-11-26T12:00:00Z",
                amount: 1,
                workingDays: [],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessDays({
                date: "2026-11-26T12:00:00Z",
                amount: -1,
                workingDays: [],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessDays({
                date: "2026-11-27T15:00:00Z",
                amount: 1,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            addBusinessDays({
                date: "2026-11-27T15:00:00Z",
                amount: 1,
                holidays: [null as never],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("keeps 02:30 after a day with a clock gap", () => {
        expect(
            addBusinessDays({
                date: "2026-03-06T02:30:00-05:00",
                amount: 1,
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-03-09T06:30:00.000Z");
        expect(
            addBusinessDays({
                date: "2026-03-06T02:30:00-05:00",
                amount: 6,
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-03-12T06:30:00.000Z");
    });

    it("moves past a skipped wall time by the length of the gap", () => {
        expect(
            addBusinessDays({
                date: "2026-03-07T02:30:00-05:00",
                amount: 1,
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-03-08T07:30:00.000Z");
    });

    it("uses the earlier instant of a repeated wall time", () => {
        expect(
            addBusinessDays({
                date: "2026-04-05T15:00:00Z",
                amount: -1,
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                timeZone: "Australia/Lord_Howe",
            }),
        ).toEqual(new Date("2026-04-04T14:30:00Z"));
    });

    it("counts across more than 3660 closed days in a row", () => {
        const holidays = Array.from({ length: 4000 }, (_, index) => ({
            date: new Date(Date.UTC(2026, 0, 1 + index)),
        }));

        expect(
            addBusinessDays({
                date: "2025-12-31T09:00:00Z",
                amount: 1,
                holidays,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2036-12-15T09:00:00.000Z");
    });

    it("answers a huge amount at once", () => {
        expect(
            addBusinessDays({
                date: "2026-01-01T00:00:00Z",
                amount: 1e12,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessDays({
                date: "2026-01-01T00:00:00Z",
                amount: -1e6,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("-001808-12-06T00:00:00.000Z");
    });

    it("leaves a skipped zone day out of the count", () => {
        expect(
            addBusinessDays({
                date: "2011-12-29T12:00:00-10:00",
                amount: 1,
                timeZone: "Pacific/Apia",
            })?.toISOString(),
        ).toBe("2012-01-01T22:00:00.000Z");
    });

    it("does not change a frozen Date or arguments object", () => {
        const date = Object.freeze(new Date("2026-11-27T15:00:00Z"));
        const time = date.getTime();
        const input = Object.freeze({
            date,
            amount: 1,
            timeZone: "UTC",
        });

        expect(addBusinessDays(input)?.toISOString()).toBe(
            "2026-11-30T15:00:00.000Z",
        );
        expect(date.getTime()).toBe(time);
        expect(input.amount).toBe(1);
    });
});
