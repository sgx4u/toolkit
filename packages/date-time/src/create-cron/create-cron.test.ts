import { describe, expect, it } from "vitest";
import { createCron } from "./create-cron.js";

describe("createCron", () => {
    const cron = createCron({ timeZone: "UTC" });

    it.each([
        {
            scenario: "the next run",
            read: () =>
                cron
                    .getNextCronRuns({
                        schedule: "0 9 * * *",
                        now: "2026-06-15T08:00:00Z",
                    })?.[0]
                    ?.toISOString(),
            expected: "2026-06-15T09:00:00.000Z",
        },
        {
            scenario: "whether a date matches",
            read: () =>
                cron.doesCronMatch({
                    schedule: "0 9 * * *",
                    date: "2026-06-15T09:00:00Z",
                }),
            expected: true,
        },
        {
            scenario: "expression validity",
            read: () => cron.isValidCronExpression({ expression: "@daily" }),
            expected: true,
        },
    ])("binds the time zone for $scenario", ({ read, expected }) => {
        expect(read()).toBe(expected);
    });

    it("parses a macro expression", () => {
        expect(
            cron.parseCronExpression({ expression: "@daily" }),
        ).toBeDefined();
    });

    it("describes a schedule with a non-empty sentence", () => {
        expect(
            cron.describeCronExpression({ schedule: "0 9 * * *" })?.length,
        ).toBeGreaterThan(0);
    });

    it("returns the previous run before the given time", () => {
        expect(
            cron
                .getPreviousCronRuns({
                    schedule: "0 9 * * *",
                    now: "2026-06-15T10:00:00Z",
                })?.[0]
                ?.toISOString(),
        ).toBe("2026-06-15T09:00:00.000Z");
    });

    it("throws a RangeError for an invalid time zone", () => {
        expect(() => createCron({ timeZone: "Not/AZone" })).toThrow(RangeError);
    });
});
