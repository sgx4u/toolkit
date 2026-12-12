import { describe, expect, it } from "vitest";
import { compareTimesOfDay } from "../index.js";

const midnight = { hour: 0, minute: 0, second: 0, millisecond: 0 };
const endOfDay = { hour: 23, minute: 59, second: 59, millisecond: 999 };

describe("compareTimesOfDay", () => {
    it("orders two times of day", () => {
        expect(
            compareTimesOfDay({
                first: { hour: 9, minute: 0, second: 0, millisecond: 0 },
                second: { hour: 17, minute: 0, second: 0, millisecond: 0 },
            }),
        ).toBe(-1);
        expect(
            compareTimesOfDay({
                first: { hour: 17, minute: 0, second: 0, millisecond: 0 },
                second: { hour: 9, minute: 0, second: 0, millisecond: 0 },
            }),
        ).toBe(1);
        expect(
            compareTimesOfDay({
                first: { hour: 9, minute: 0, second: 0, millisecond: 0 },
                second: { hour: 9, minute: 0, second: 0, millisecond: 0 },
            }),
        ).toBe(0);
    });

    it("uses milliseconds so midnight is before the last instant of the day", () => {
        expect(
            compareTimesOfDay({
                first: midnight,
                second: {
                    hour: 0,
                    minute: 0,
                    second: 0,
                    millisecond: 1,
                },
            }),
        ).toBe(-1);
        expect(compareTimesOfDay({ first: endOfDay, second: midnight })).toBe(
            1,
        );
        expect(
            compareTimesOfDay({ first: endOfDay, second: { ...endOfDay } }),
        ).toBe(0);
    });

    it("returns undefined for a value that is not a time of day", () => {
        expect(
            compareTimesOfDay({
                first: null as never,
                second: midnight,
            }),
        ).toBeUndefined();
        expect(
            compareTimesOfDay({ first: midnight, second: null as never }),
        ).toBeUndefined();
    });
});

describe("compareTimesOfDay unusable times", () => {
    const valid = { hour: 9, minute: 0, second: 0, millisecond: 0 };

    it.each([
        { scenario: "null", time: null as never },
        { scenario: "a string", time: "09:00" as never },
        { scenario: "a non-finite hour", time: { ...valid, hour: Number.NaN } },
        {
            scenario: "a non-finite minute",
            time: { ...valid, minute: Number.NaN },
        },
        {
            scenario: "a non-finite second",
            time: { ...valid, second: Number.NaN },
        },
        {
            scenario: "a non-finite millisecond",
            time: { ...valid, millisecond: Number.POSITIVE_INFINITY },
        },
    ])("returns undefined when either time is $scenario", ({ time }) => {
        expect(
            compareTimesOfDay({ first: time, second: valid }),
        ).toBeUndefined();
        expect(
            compareTimesOfDay({ first: valid, second: time }),
        ).toBeUndefined();
    });
});

describe("compareTimesOfDay fields outside a clock", () => {
    it.each([{ hour: 99 }, { minute: 60 }, { second: -1 }, { hour: 1.5 }])(
        "returns undefined for %o",
        (field) => {
            const noon = { hour: 12, minute: 0, second: 0, millisecond: 0 };
            expect(
                compareTimesOfDay({
                    first: { ...noon, ...field },
                    second: noon,
                }),
            ).toBeUndefined();
        },
    );
});
