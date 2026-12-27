import { describe, expect, it } from "vitest";
import { getPreviousBusinessDay } from "./get-previous-business-day.js";

const utc = { timeZone: "UTC" };

describe("getPreviousBusinessDay", () => {
    it("returns the start of the previous weekday", () => {
        expect(
            getPreviousBusinessDay({
                date: "2026-11-30T15:00:00Z",
                ...utc,
            })?.toISOString(),
        ).toBe("2026-11-27T00:00:00.000Z");
        expect(
            getPreviousBusinessDay({
                date: "2026-11-27T15:00:00Z",
                ...utc,
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });

    it("leaves the current business day and skips a holiday", () => {
        expect(
            getPreviousBusinessDay({
                date: "2026-11-26T15:00:00Z",
                ...utc,
            })?.toISOString(),
        ).toBe("2026-11-25T00:00:00.000Z");
        expect(
            getPreviousBusinessDay({
                date: "2026-11-28T15:00:00Z",
                ...utc,
            })?.toISOString(),
        ).toBe("2026-11-27T00:00:00.000Z");
        expect(
            getPreviousBusinessDay({
                date: "2026-11-30T15:00:00Z",
                timeZone: "UTC",
                holidays: ["2026-11-27"],
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            getPreviousBusinessDay({
                date: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
                workingDays: [],
            }),
        ).toBeUndefined();
    });

    it("rejects a date that is not real", () => {
        expect(
            getPreviousBusinessDay({ date: "nope", ...utc }),
        ).toBeUndefined();
        expect(
            getPreviousBusinessDay({
                date: new Date(-8.64e15),
                ...utc,
            }),
        ).toBeUndefined();
    });

    it("uses the system zone when timeZone is omitted", () => {
        const date = "2026-11-30T15:00:00Z";
        const omitted = getPreviousBusinessDay({ date });
        const system = Intl.DateTimeFormat().resolvedOptions().timeZone;

        expect(omitted?.toISOString()).toBe(
            getPreviousBusinessDay({
                date,
                timeZone: system,
            })?.toISOString(),
        );
        expect(
            getPreviousBusinessDay({
                date,
                timeZone: "UTC",
                workingDays: [1, 2, 3, 4, 5],
            })?.toISOString(),
        ).toBe("2026-11-27T00:00:00.000Z");
    });

    it("starts the previous Friday at New York midnight", () => {
        expect(
            getPreviousBusinessDay({
                date: "2024-03-11T15:00:00Z",
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-03-08T05:00:00.000Z");
        expect(
            getPreviousBusinessDay({
                date: "2024-03-11T15:00:00Z",
                ...utc,
            })?.toISOString(),
        ).toBe("2024-03-08T00:00:00.000Z");
    });

    it("accepts the bare date form", () => {
        expect(getPreviousBusinessDay("2026-11-30T15:00:00Z")).toBeInstanceOf(
            Date,
        );
    });

    it("does not change a frozen Date", () => {
        const date = Object.freeze(new Date("2026-11-30T15:00:00Z"));
        const time = date.getTime();

        expect(getPreviousBusinessDay({ date, ...utc })?.toISOString()).toBe(
            "2026-11-27T00:00:00.000Z",
        );
        expect(date.getTime()).toBe(time);
    });
});
