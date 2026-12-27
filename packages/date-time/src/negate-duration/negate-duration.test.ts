import { describe, expect, it } from "vitest";
import { negateDuration } from "./negate-duration.js";

describe("negateDuration", () => {
    it("flips every field and leaves the input unchanged", () => {
        const duration = { years: 1, months: 2, days: 3, hours: 4, minutes: 0 };
        const negated = negateDuration(duration);

        expect(negated).toEqual({
            years: -1,
            months: -2,
            days: -3,
            hours: -4,
            minutes: 0,
        });
        expect(duration).toEqual({
            years: 1,
            months: 2,
            days: 3,
            hours: 4,
            minutes: 0,
        });
        expect(negateDuration({ hours: -2, seconds: -1.5 })).toEqual({
            hours: 2,
            seconds: 1.5,
        });
        expect(negateDuration({ hours: -2, minutes: -30 })).toEqual({
            hours: 2,
            minutes: 30,
        });
        expect(negateDuration({})).toEqual({});
        expect(negateDuration({ hours: 0 })).toEqual({ hours: 0 });
        expect(negateDuration({ milliseconds: 0 })).toEqual({
            milliseconds: 0,
        });
        expect(negateDuration(negated!)).toEqual(duration);
    });

    it("returns undefined when the value is not a single-sign duration", () => {
        expect(negateDuration({ days: 1, hours: -1 })).toBeUndefined();
        expect(negateDuration({ days: 1.5 })).toBeUndefined();
        expect(negateDuration({ hours: Number.NaN })).toBeUndefined();
        expect(
            negateDuration({ fortnights: 1 } as unknown as { hours: number }),
        ).toBeUndefined();
    });

    it("does not change a frozen duration", () => {
        const duration = Object.freeze({ hours: 2, minutes: 0 });

        expect(negateDuration(duration)).toEqual({ hours: -2, minutes: 0 });
        expect(duration).toEqual({ hours: 2, minutes: 0 });
    });
});
