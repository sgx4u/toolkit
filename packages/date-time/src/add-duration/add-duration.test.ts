import { describe, expect, it } from "vitest";
import { addDuration } from "./add-duration.js";

describe("addDuration", () => {
    it("matches every example", () => {
        expect(
            addDuration({
                date: "2026-01-31T00:00:00Z",
                duration: { months: 1 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-02-28T00:00:00.000Z");
        expect(
            addDuration({
                date: "2024-03-09T14:00:00Z",
                duration: { days: 1 },
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-03-10T13:00:00.000Z");
        expect(
            addDuration({
                date: "2024-03-09T14:00:00Z",
                duration: { hours: 24 },
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-03-10T14:00:00.000Z");
    });

    it("clamps month ends, keeps field order, and rejects a missing day", () => {
        expect(
            addDuration({
                date: "2024-01-31T00:00:00Z",
                duration: { months: 1 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2024-02-29T00:00:00.000Z");
        expect(
            addDuration({
                date: "2026-01-31T00:00:00Z",
                duration: { months: 1, days: 1 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-03-01T00:00:00.000Z");
        expect(
            addDuration({
                date: "2026-01-01T00:00:00Z",
                duration: { seconds: 1, hours: 1 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-01-01T01:00:01.000Z");
        expect(
            addDuration({
                date: "2026-01-31T00:00:00Z",
                duration: { months: 1 },
                timeZone: "UTC",
                overflow: "reject",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for unusable values", () => {
        expect(
            addDuration({
                date: "2026-01-01T00:00:00Z",
                duration: { days: 1, hours: -1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addDuration({
                date: "2024-02-30",
                duration: { days: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addDuration({
                date: "2026-01-01T00:00:00Z",
                duration: { days: 1 },
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            addDuration({
                date: "2026-03-07T07:30:00Z",
                duration: { days: 1 },
                timeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
        expect(
            addDuration({
                date: "2026-03-01T00:00:00Z",
                duration: { years: Number.MAX_VALUE },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen date or arguments object", () => {
        const date = Object.freeze(new Date("2026-01-15T00:00:00Z"));
        const time = date.getTime();
        const duration = Object.freeze({ days: 1 });
        const input = Object.freeze({
            date,
            duration,
            timeZone: "UTC",
        });

        expect(addDuration(input)?.toISOString()).toBe(
            "2026-01-16T00:00:00.000Z",
        );
        expect(date.getTime()).toBe(time);
        expect(duration).toEqual({ days: 1 });
    });

    it.each([
        [{ seconds: 1.001 }, 1001],
        [{ seconds: -1.001 }, -1001],
        [{ minutes: 1.001 }, 60_060],
    ])("adds the decimal fraction of %j in full", (duration, expected) => {
        expect(addDuration({ date: 0, duration })?.getTime()).toBe(expected);
    });
});

describe("addDuration undefined fields", () => {
    it("treats a duration field that is undefined as left out", () => {
        const result = addDuration({
            date: "2024-01-01T00:00:00Z",
            // A caller without `exactOptionalPropertyTypes` can pass this.
            duration: { hours: 1, minutes: undefined as unknown as number },
            timeZone: "UTC",
        });

        expect(result?.toISOString()).toBe("2024-01-01T01:00:00.000Z");
    });
});
