import { describe, expect, it } from "vitest";
import {
    clampDate,
    compareDates,
    findClosestDate,
    findClosestDateIndex,
    getEarliestDate,
    getLatestDate,
    isAfter,
    isBefore,
    isFuture,
    isPast,
    isSameInstant,
} from "../index.js";

const midnightInKolkata = "2025-12-31T18:30:00.000Z";
const timeZone = "Asia/Kolkata";
const date = "2026-01-01";

describe("a date-only string in a comparison", () => {
    it("is midnight in the given zone", () => {
        expect(
            isSameInstant({ first: date, second: midnightInKolkata, timeZone }),
        ).toBe(true);
        expect(
            compareDates({ first: date, second: midnightInKolkata, timeZone }),
        ).toBe(0);
        const reference = "2025-12-31T20:00:00Z";
        expect(isBefore({ date, reference, timeZone })).toBe(true);
        expect(isBefore({ date, reference, timeZone: "UTC" })).toBe(false);
        expect(isAfter({ date, reference, timeZone })).toBe(false);
        expect(isAfter({ date, reference, timeZone: "UTC" })).toBe(true);
        expect(isPast({ date, now: reference, timeZone })).toBe(true);
        expect(isPast({ date, now: reference, timeZone: "UTC" })).toBe(false);
        expect(isFuture({ date, now: reference, timeZone })).toBe(false);
        expect(isFuture({ date, now: reference, timeZone: "UTC" })).toBe(true);
    });

    it.each([
        { zone: "Asia/Kolkata", midnight: midnightInKolkata },
        { zone: "America/New_York", midnight: "2026-01-01T05:00:00.000Z" },
    ])("is midnight in $zone in a list", ({ zone, midnight }) => {
        const options = { dates: [date], timeZone: zone };
        for (const result of [
            getEarliestDate(options),
            getLatestDate(options),
            findClosestDate({
                target: date,
                candidates: [date],
                timeZone: zone,
            }),
            clampDate({ date, start: date, end: date, timeZone: zone }),
        ]) {
            expect(result?.toISOString()).toBe(midnight);
        }
    });

    it("is compared with the target in the given zone", () => {
        expect(
            findClosestDateIndex({
                target: midnightInKolkata,
                candidates: ["2026-01-01T00:00:00Z", date],
                timeZone,
            }),
        ).toBe(1);
    });
});
