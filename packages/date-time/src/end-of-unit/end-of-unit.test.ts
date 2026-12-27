import { describe, expect, it } from "vitest";
import { endOfUnit } from "./end-of-unit.js";

describe("endOfUnit", () => {
    it("matches every example", () => {
        expect(
            endOfUnit({
                date: "2026-11-26T15:45:00Z",
                unit: "day",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T23:59:59.999Z");
        expect(
            endOfUnit({
                date: "2026-11-26T15:45:00Z",
                unit: "year",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-31T23:59:59.999Z");
    });

    it("ends February on the leap day and a skipped-midnight day at the next midnight", () => {
        expect(
            endOfUnit({
                date: "2024-02-10T00:00:00Z",
                unit: "month",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2024-02-29T23:59:59.999Z");
        expect(
            endOfUnit({
                date: "1991-10-20T12:00:00Z",
                unit: "day",
                timeZone: "America/Sao_Paulo",
            })?.toISOString(),
        ).toBe("1991-10-21T01:59:59.999Z");
    });

    it.each([
        {
            scenario: "a day whose last hour repeats at the second midnight",
            date: "2018-02-17T12:00:00Z",
            unit: "day",
            timeZone: "America/Sao_Paulo",
            expected: "2018-02-18T02:59:59.999Z",
        },
        {
            scenario: "an hour that repeats its second half after the repeat",
            date: "2026-04-04T14:10:00Z",
            unit: "hour",
            timeZone: "Australia/Lord_Howe",
            expected: "2026-04-04T15:29:59.999Z",
        },
        {
            scenario: "an hour the clock jumps out of at the jump",
            date: "2010-03-14T03:30:30Z",
            unit: "hour",
            timeZone: "America/St_Johns",
            expected: "2010-03-14T03:30:59.999Z",
        },
    ] as const)("ends $scenario", ({ date, unit, timeZone, expected }) => {
        expect(endOfUnit({ date, unit, timeZone })?.toISOString()).toBe(
            expected,
        );
    });

    it("returns undefined for unusable values", () => {
        expect(
            endOfUnit({
                date: "2024-02-30",
                unit: "day",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            endOfUnit({
                date: "2026-11-26T15:45:00Z",
                unit: "fortnight" as never,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            endOfUnit({
                date: "2026-11-26T15:45:00Z",
                unit: "day",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input date", () => {
        const date = new Date("2026-11-26T15:45:00Z");
        const time = date.getTime();

        expect(
            endOfUnit({ date, unit: "day", timeZone: "UTC" })?.toISOString(),
        ).toBe("2026-11-26T23:59:59.999Z");
        expect(date.getTime()).toBe(time);
    });
});
