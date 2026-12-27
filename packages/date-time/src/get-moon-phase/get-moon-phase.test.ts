import { describe, expect, it } from "vitest";
import { getMoonPhase } from "./get-moon-phase.js";

describe("getMoonPhase", () => {
    it.each([
        ["2000-01-06T18:14Z", "new-moon", 0],
        ["2024-01-18T03:53Z", "first-quarter", 0.25],
        ["2000-01-21T04:40Z", "full-moon", 0.5],
        ["2024-01-04T03:30Z", "last-quarter", 0.75],
        ["2024-04-08T18:21Z", "new-moon", 0],
        ["2025-09-07T18:09Z", "full-moon", 0.5],
        ["1900-01-08T05:40Z", "first-quarter", 0.25],
        ["2099-09-07T21:19Z", "last-quarter", 0.75],
        ["1977-02-18T03:37Z", "new-moon", 0],
        ["2044-01-21T23:47Z", "last-quarter", 0.75],
    ])("is within ten minutes of the published %s %s", (date, name, place) => {
        const phase = getMoonPhase(date);
        const distance = Math.abs((phase?.fraction ?? 0) - place);

        expect(phase?.name).toBe(name);
        // Ten minutes of a mean month, as a share of the cycle.
        expect(Math.min(distance, 1 - distance)).toBeLessThan(
            10 / (29.53 * 24 * 60),
        );
    });

    it("gives the lit share of the disc", () => {
        expect(getMoonPhase("2024-04-08T18:21Z")?.illumination).toBeCloseTo(
            0,
            4,
        );
        expect(getMoonPhase("2024-01-18T03:53Z")?.illumination).toBeCloseTo(
            0.5,
            2,
        );
        expect(getMoonPhase("2025-09-07T18:09Z")?.illumination).toBeCloseTo(
            1,
            4,
        );
    });

    it("names the phases between the principal ones", () => {
        expect(getMoonPhase("2000-01-10T00:00:00Z")?.name).toBe(
            "waxing-crescent",
        );
        expect(getMoonPhase("2000-01-17T12:00:00Z")?.name).toBe(
            "waxing-gibbous",
        );
        expect(getMoonPhase("2000-01-25T00:00:00Z")?.name).toBe(
            "waning-gibbous",
        );
        expect(getMoonPhase("2000-02-01T00:00:00Z")?.name).toBe(
            "waning-crescent",
        );
    });

    it("keeps the fraction in [0, 1) and rising over a cycle", () => {
        const start = Date.parse("1990-01-01T00:00:00Z");
        for (let hour = 0; hour < 24 * 60; hour += 1) {
            const before = getMoonPhase(start + hour * 3_600_000)!.fraction;
            const after = getMoonPhase(
                start + (hour + 1) * 3_600_000,
            )!.fraction;

            expect(before).toBeGreaterThanOrEqual(0);
            expect(before).toBeLessThan(1);
            expect(after > before || before > 0.99).toBe(true);
        }
    });

    it("returns undefined for a date that is not usable", () => {
        expect(getMoonPhase("nope")).toBeUndefined();
        expect(getMoonPhase(new Date(Number.NaN))).toBeUndefined();
    });

    it("does not mutate a frozen date", () => {
        const date = Object.freeze(new Date("2000-01-06T18:14:00.000Z"));
        const time = date.getTime();

        expect(getMoonPhase(date)?.name).toBe("new-moon");
        expect(date.getTime()).toBe(time);
    });

    it("reads a date-only string as midnight in the system zone", () => {
        expect(getMoonPhase("2026-11-26")).toEqual(
            getMoonPhase(new Date(2026, 10, 26)),
        );
    });
});
