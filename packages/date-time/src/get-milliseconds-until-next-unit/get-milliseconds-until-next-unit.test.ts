import { describe, expect, it } from "vitest";
import { getMillisecondsUntilNextUnit } from "./get-milliseconds-until-next-unit.js";

describe("getMillisecondsUntilNextUnit", () => {
    it("matches every example", () => {
        expect(
            getMillisecondsUntilNextUnit({
                unit: "hour",
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(3600000);
        expect(
            getMillisecondsUntilNextUnit({
                unit: "hour",
                now: "2026-01-01T00:30:00Z",
                timeZone: "UTC",
            }),
        ).toBe(1800000);
        expect(
            getMillisecondsUntilNextUnit({
                unit: "week",
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 1,
            }),
        ).toBe(345600000);
    });

    it("accepts the bare form and stays positive at a boundary", () => {
        const delay = getMillisecondsUntilNextUnit("hour");
        expect(delay).toBeGreaterThan(0);
        expect(delay).toBeLessThanOrEqual(3_600_000);
        expect(
            getMillisecondsUntilNextUnit({
                unit: "millisecond",
                now: "2026-01-01T00:00:00.000Z",
                timeZone: "UTC",
            }),
        ).toBe(1);
    });

    it("returns undefined for an unusable now or zone", () => {
        expect(
            getMillisecondsUntilNextUnit({
                unit: "hour",
                now: "2024-02-30",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getMillisecondsUntilNextUnit({
                unit: "hour",
                now: "2026-01-01T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });
});
