import { describe, expect, it } from "vitest";
import { addDurations } from "./add-durations.js";

describe("addDurations", () => {
    it("adds fields and drops zeros", () => {
        expect(
            addDurations({ first: { hours: 1 }, second: { minutes: 30 } }),
        ).toEqual({
            hours: 1,
            minutes: 30,
        });
        expect(
            addDurations({ first: { hours: 2 }, second: { hours: -1 } }),
        ).toEqual({
            hours: 1,
        });
        expect(
            addDurations({ first: { hours: 1 }, second: { hours: -1 } }),
        ).toEqual({});
        expect(addDurations({ first: {}, second: {} })).toEqual({});
    });

    it("keeps months unnormalized at a year boundary", () => {
        expect(
            addDurations({ first: { months: 11 }, second: { months: 1 } }),
        ).toEqual({
            months: 12,
        });
        expect(
            addDurations({ first: { years: 1 }, second: { days: 1 } }),
        ).toEqual({
            years: 1,
            days: 1,
        });
    });

    it("returns undefined for a sum that mixes signs and for bad data", () => {
        expect(
            addDurations({ first: { hours: 1 }, second: { days: -1 } }),
        ).toBeUndefined();
        expect(
            addDurations({ first: { days: 1 }, second: { hours: -1 } }),
        ).toBeUndefined();
        expect(
            addDurations({
                first: { hours: 1, days: -1 },
                second: { hours: 1 },
            }),
        ).toBeUndefined();
        expect(
            addDurations({
                first: { hours: 1, extra: 1 } as never,
                second: { minutes: 1 },
            }),
        ).toBeUndefined();
        expect(
            addDurations({
                first: { hours: 1 },
                second: { hours: Number.NaN },
            }),
        ).toBeUndefined();
    });

    it("writes the clock fields again when a fraction would not be on the smallest field", () => {
        expect(
            addDurations({ first: { hours: 1.5 }, second: { minutes: 30 } }),
        ).toEqual({ hours: 2 });
        expect(
            addDurations({
                first: { days: 1, hours: 0.5 },
                second: { seconds: 30 },
            }),
        ).toEqual({ days: 1, minutes: 30, seconds: 30 });
        expect(
            addDurations({ first: { hours: -1.5 }, second: { minutes: -45 } }),
        ).toEqual({ hours: -2, minutes: -15 });
    });

    it.each(["years", "days", "hours", "milliseconds"] as const)(
        "returns undefined when the %s cannot be written",
        (field) => {
            const huge = { [field]: Number.MAX_VALUE };

            expect(addDurations({ first: huge, second: huge })).toBeUndefined();
        },
    );

    it("adds no stray part of a millisecond", () => {
        expect(
            addDurations({ first: { hours: 1.1 }, second: { minutes: 1 } }),
        ).toEqual({ hours: 1, minutes: 7 });
    });

    it("keeps every millisecond of a very long sum", () => {
        expect(
            addDurations({
                first: { hours: 1.5 },
                second: { milliseconds: 1_000_000_000_000_001 },
            }),
        ).toEqual({
            hours: 277_777_779,
            minutes: 16,
            seconds: 40,
            milliseconds: 1,
        });
    });

    it("does not change frozen duration objects", () => {
        const first = Object.freeze({ hours: 1 });
        const second = Object.freeze({ minutes: 30 });
        const input = Object.freeze({ first, second });

        expect(addDurations(input)).toEqual({ hours: 1, minutes: 30 });
        expect(first).toEqual({ hours: 1 });
        expect(second).toEqual({ minutes: 30 });
    });
});
