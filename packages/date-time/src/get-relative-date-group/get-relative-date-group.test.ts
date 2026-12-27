import { afterEach, describe, expect, it, vi } from "vitest";
import { differenceInCalendarUnit } from "../difference-in-calendar-unit/difference-in-calendar-unit.js";
import { getRelativeDateGroup } from "./get-relative-date-group.js";

describe("getRelativeDateGroup", () => {
    it("names the nearby calendar days", () => {
        const now = "2026-11-26T12:00:00Z";
        expect(
            getRelativeDateGroup({
                date: "2026-11-27T01:00:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toBe("future");
        expect(
            getRelativeDateGroup({
                date: "2026-11-26T18:00:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toBe("today");
        expect(
            getRelativeDateGroup({
                date: "2026-11-25T12:00:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toBe("yesterday");
        expect(
            getRelativeDateGroup({
                date: "2026-11-20T12:00:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toBe("previous7Days");
        expect(
            getRelativeDateGroup({
                date: "2026-11-19T12:00:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toBe("previous7Days");
        expect(
            getRelativeDateGroup({
                date: "2026-11-18T12:00:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toBe("previous30Days");
        expect(
            getRelativeDateGroup({
                date: "2026-10-27T12:00:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toBe("previous30Days");
        expect(
            getRelativeDateGroup({
                date: "2026-10-26T12:00:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toBe("2026-10");
        expect(
            getRelativeDateGroup({
                date: "2026-10-01T12:00:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toBe("2026-10");
    });

    it("changes group at local midnight", () => {
        expect(
            getRelativeDateGroup({
                date: "2026-11-26T20:00:00Z",
                now: "2026-11-26T12:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("future");
        expect(
            getRelativeDateGroup({
                date: "2026-11-25T20:00:00Z",
                now: "2026-11-26T12:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("today");
    });

    it("agrees with differenceInCalendarUnit", () => {
        const now = "2026-11-26T12:00:00Z";
        for (let offset = -40; offset <= 3; offset += 1) {
            const date = new Date(Date.UTC(2026, 10, 26 + offset, 12));
            const days = differenceInCalendarUnit({
                later: date,
                earlier: now,
                unit: "day",
                timeZone: "UTC",
            }) as number;
            const group = getRelativeDateGroup({
                date,
                now,
                timeZone: "UTC",
            });
            if (days > 0) expect(group).toBe("future");
            else if (days === 0) expect(group).toBe("today");
            else if (days === -1) expect(group).toBe("yesterday");
            else if (days >= -7) expect(group).toBe("previous7Days");
            else if (days >= -30) expect(group).toBe("previous30Days");
            else expect(group).toBe(date.toISOString().slice(0, 7));
        }
    });

    it("returns undefined for unusable input", () => {
        expect(
            getRelativeDateGroup({
                date: "2024-02-30",
                now: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getRelativeDateGroup({
                date: "2026-11-26T12:00:00Z",
                now: "2026-11-26T12:00:00Z",
                timeZone: "Not/AZone",
            }),
        ).toBeUndefined();
    });
});

describe("getRelativeDateGroup without `now`", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("reads the current time, for the bare date and the arguments object", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-26T12:00:00Z"));

        expect(getRelativeDateGroup(new Date("2026-11-26T12:00:00Z"))).toBe(
            "today",
        );
        expect(
            getRelativeDateGroup({
                date: "2026-11-25T18:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe("yesterday");
    });

    it("returns undefined for a `now` that is not a date", () => {
        expect(
            getRelativeDateGroup({
                date: "2026-11-25T18:00:00Z",
                now: "2026-02-30",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});
