import { describe, expect, it } from "vitest";
import { addDuration } from "../index.js";

describe("addDuration", () => {
    it("clamps month ends and keeps clock time across daylight saving", () => {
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
        expect(() =>
            addDuration({
                date: "2026-01-31T00:00:00Z",
                duration: { months: 1 },
                timeZone: "UTC",
                overflow: "reject",
            }),
        ).toThrow(RangeError);
        expect(
            addDuration({
                date: "2026-01-01T00:00:00Z",
                duration: { days: 1, hours: -1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("addDuration overflow validation", () => {
    it("throws for an unknown overflow mode", () => {
        expect(() =>
            addDuration({
                date: "2026-01-31T00:00:00Z",
                duration: { months: 1 },
                timeZone: "UTC",
                overflow: "wrap" as never,
            }),
        ).toThrow(RangeError);
    });
});

describe("addDuration field order", () => {
    it("adds a duration whose larger field is listed after a smaller one", () => {
        expect(
            addDuration({
                date: "2026-01-01T00:00:00Z",
                duration: { seconds: 1, hours: 1 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-01-01T01:00:01.000Z");
    });
});

describe("addDuration disambiguation validation", () => {
    it("throws a TypeError when disambiguation is not text", () => {
        expect(() =>
            addDuration({
                date: "2026-01-01T00:00:00Z",
                duration: { days: 1 },
                timeZone: "UTC",
                disambiguation: 5 as never,
            }),
        ).toThrow(TypeError);
    });
});

describe("addDuration with the largest numbers", () => {
    it.each(["years", "months", "weeks", "days", "hours"] as const)(
        "returns undefined for too many %s",
        (field) => {
            for (const timeZone of ["UTC", "America/New_York"]) {
                expect(
                    addDuration({
                        date: "2026-03-01T00:00:00Z",
                        duration: { [field]: Number.MAX_VALUE },
                        timeZone,
                    }),
                ).toBeUndefined();
            }
        },
    );
});
