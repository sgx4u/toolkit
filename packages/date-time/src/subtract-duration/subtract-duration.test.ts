import { describe, expect, it } from "vitest";
import { subtractDuration } from "./subtract-duration.js";

describe("subtractDuration", () => {
    it("matches every example", () => {
        expect(
            subtractDuration({
                date: "2026-03-31T00:00:00Z",
                duration: { months: 1 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-02-28T00:00:00.000Z");
        expect(
            subtractDuration({
                date: "2024-03-10T13:00:00Z",
                duration: { days: 1 },
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-03-09T14:00:00.000Z");
        expect(
            subtractDuration({
                date: "2024-03-10T13:00:00Z",
                duration: { hours: 24 },
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-03-09T13:00:00.000Z");
    });

    it("returns undefined for unusable values and reject overflow", () => {
        expect(
            subtractDuration({
                date: "2026-03-31T00:00:00Z",
                duration: { months: 1 },
                timeZone: "UTC",
                overflow: "reject",
            }),
        ).toBeUndefined();
        expect(
            subtractDuration({
                date: "not-a-date",
                duration: { days: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            subtractDuration({
                date: "2026-03-31T00:00:00Z",
                duration: { days: 1, hours: -1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            subtractDuration({
                date: "2026-03-31T00:00:00Z",
                duration: { days: 1 },
                timeZone: "Nope/Zone",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input date", () => {
        const date = new Date("2026-03-31T00:00:00Z");
        const time = date.getTime();

        expect(
            subtractDuration({
                date,
                duration: { months: 1 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-02-28T00:00:00.000Z");
        expect(date.getTime()).toBe(time);
    });
});
