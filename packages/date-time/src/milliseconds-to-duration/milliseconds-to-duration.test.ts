import { describe, expect, it } from "vitest";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { millisecondsToDuration } from "./milliseconds-to-duration.js";

describe("millisecondsToDuration", () => {
    it("splits a length into days and clock fields by default", () => {
        expect(millisecondsToDuration({ milliseconds: 5_400_000 })).toEqual({
            hours: 1,
            minutes: 30,
        });
        expect(millisecondsToDuration(5_400_000)).toEqual({
            hours: 1,
            minutes: 30,
        });
        expect(millisecondsToDuration({ milliseconds: 90_061_001 })).toEqual({
            days: 1,
            hours: 1,
            minutes: 1,
            seconds: 1,
            milliseconds: 1,
        });
        expect(
            millisecondsToDuration({ milliseconds: MILLISECONDS_PER_DAY }),
        ).toEqual({
            days: 1,
        });
        expect(millisecondsToDuration({ milliseconds: 0 })).toEqual({});
        expect(millisecondsToDuration({ milliseconds: -5_400_000 })).toEqual({
            hours: -1,
            minutes: -30,
        });
        expect(millisecondsToDuration({ milliseconds: 1_500.5 })).toEqual({
            seconds: 1,
            milliseconds: 500.5,
        });
    });

    it("honors the largest and smallest units", () => {
        expect(
            millisecondsToDuration({
                milliseconds: 8 * MILLISECONDS_PER_DAY,
                largestUnit: "week",
            }),
        ).toEqual({ weeks: 1, days: 1 });
        expect(
            millisecondsToDuration({
                milliseconds: 6 * MILLISECONDS_PER_DAY,
                largestUnit: "week",
            }),
        ).toEqual({ days: 6 });
        expect(
            millisecondsToDuration({
                milliseconds: -8 * MILLISECONDS_PER_DAY,
                largestUnit: "week",
            }),
        ).toEqual({ weeks: -1, days: -1 });
        expect(
            millisecondsToDuration({
                milliseconds: 1_500,
                largestUnit: "second",
                smallestUnit: "second",
            }),
        ).toEqual({ seconds: 1.5 });
        expect(
            millisecondsToDuration({
                milliseconds: 5_400_000,
                largestUnit: "hour",
                smallestUnit: "hour",
            }),
        ).toEqual({ hours: 1.5 });
        expect(
            millisecondsToDuration({
                milliseconds: 90_000,
                smallestUnit: "minute",
            }),
        ).toEqual({ minutes: 1.5 });
    });

    it("returns undefined when the units are out of order or the length is not finite", () => {
        expect(
            millisecondsToDuration({
                milliseconds: 1_000,
                largestUnit: "second",
                smallestUnit: "minute",
            }),
        ).toBeUndefined();
        expect(
            millisecondsToDuration({ milliseconds: Number.NaN }),
        ).toBeUndefined();
        expect(
            millisecondsToDuration({ milliseconds: Number.POSITIVE_INFINITY }),
        ).toBeUndefined();
        expect(millisecondsToDuration(Number.NaN)).toBeUndefined();
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            milliseconds: 5_400_000,
            largestUnit: "day" as const,
        });

        expect(millisecondsToDuration(input)).toEqual({
            hours: 1,
            minutes: 30,
        });
        expect(input).toEqual({
            milliseconds: 5_400_000,
            largestUnit: "day",
        });
    });
});
