import { describe, expect, it } from "vitest";
import { addDuration } from "../add-duration/add-duration.js";
import { getBillingPeriod } from "./get-billing-period.js";

describe("getBillingPeriod", () => {
    it("counts every monthly boundary from the anchor", () => {
        const first = getBillingPeriod({
            anchor: "2026-01-31T00:00:00Z",
            date: "2026-01-31T00:00:00Z",
            every: { months: 1 },
            timeZone: "UTC",
        });
        expect(first?.index).toBe(0);
        expect(first?.start.toISOString()).toBe("2026-01-31T00:00:00.000Z");
        expect(first?.end.toISOString()).toBe("2026-02-28T00:00:00.000Z");

        const second = getBillingPeriod({
            anchor: "2026-01-31T00:00:00Z",
            date: "2026-02-28T00:00:00Z",
            every: { months: 1 },
            timeZone: "UTC",
        });
        expect(second?.index).toBe(1);
        expect(second?.start.toISOString()).toBe("2026-02-28T00:00:00.000Z");
        expect(second?.end.toISOString()).toBe("2026-03-31T00:00:00.000Z");

        const march = getBillingPeriod({
            anchor: "2026-01-31T00:00:00Z",
            date: "2026-03-15T00:00:00Z",
            every: { months: 1 },
            timeZone: "UTC",
        });
        expect(march?.index).toBe(1);
        expect(march?.end.toISOString()).toBe("2026-03-31T00:00:00.000Z");
    });

    it("finds a yearly period far from the anchor", () => {
        const period = getBillingPeriod({
            anchor: "2000-02-29T12:00:00Z",
            date: "2026-03-01T00:00:00Z",
            every: { years: 1 },
            timeZone: "UTC",
        });
        expect(period?.index).toBe(26);
        expect(period?.start.toISOString()).toBe("2026-02-28T12:00:00.000Z");
        expect(period?.end.toISOString()).toBe("2027-02-28T12:00:00.000Z");
    });

    it("keeps a daily wall time across a clock change", () => {
        const period = getBillingPeriod({
            anchor: "2024-03-09T14:00:00Z",
            date: "2024-03-10T16:00:00Z",
            every: { days: 1 },
            timeZone: "America/New_York",
        });
        expect(period?.start.toISOString()).toBe("2024-03-10T13:00:00.000Z");
        expect(period?.end.toISOString()).toBe("2024-03-11T13:00:00.000Z");
    });

    it("matches walking period by period from the anchor", () => {
        const anchor = "2026-01-31T08:30:00Z";
        const every = { months: 1 } as const;
        let cursor = new Date(anchor);
        for (let index = 0; index < 8; index += 1) {
            const next = addDuration({
                date: anchor,
                duration: { months: index + 1 },
                timeZone: "UTC",
            });
            const inside = new Date(cursor.getTime() + 3_600_000);
            const period = getBillingPeriod({
                anchor,
                date: inside,
                every,
                timeZone: "UTC",
            });
            expect(period?.index).toBe(index);
            expect(period?.start.toISOString()).toBe(cursor.toISOString());
            expect(period?.end.toISOString()).toBe(next?.toISOString());
            cursor = next as Date;
        }
    });

    it("reads a period next to a day the zone skipped", () => {
        // Samoa had no 30 December 2011, so two boundaries fall together.
        const period = getBillingPeriod({
            anchor: "2011-12-29",
            date: "2011-12-31",
            every: { days: 1 },
            timeZone: "Pacific/Apia",
        });

        expect(period).toEqual({
            start: new Date("2011-12-30T10:00:00Z"),
            end: new Date("2011-12-31T10:00:00Z"),
            index: 2,
        });
    });

    it("reads a period near the end of the range of Date", () => {
        const every = { years: 50_000 };
        const anchor = "2026-01-01T00:00:00Z";
        const period = getBillingPeriod({
            anchor,
            date: Date.UTC(210_000, 0, 1),
            every,
            timeZone: "UTC",
        });

        expect(period?.index).toBe(4);
        expect(period?.start.getTime()).toBe(Date.UTC(202_026, 0, 1));
        expect(
            getBillingPeriod({
                anchor,
                date: Date.UTC(270_000, 0, 1),
                every,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("counts one-millisecond periods over a century", () => {
        const date = Date.UTC(2100, 0, 1);

        expect(
            getBillingPeriod({
                anchor: 0,
                date,
                every: { milliseconds: 1 },
                timeZone: "UTC",
            }),
        ).toEqual({
            start: new Date(date),
            end: new Date(date + 1),
            index: date,
        });
    });

    it("starts the first period at an anchor in the later pass of a repeated hour", () => {
        for (const every of [{ days: 1 }, { months: 1 }]) {
            const period = getBillingPeriod({
                anchor: "2024-11-03T06:30:00.000Z",
                date: "2024-11-03T06:30:00.000Z",
                every,
                timeZone: "America/New_York",
            });
            expect(period?.index).toBe(0);
            expect(period?.start.toISOString()).toBe(
                "2024-11-03T06:30:00.000Z",
            );
            expect(period?.end.toISOString()).toBe(
                addDuration({
                    date: "2024-11-03T06:30:00.000Z",
                    duration: every,
                    timeZone: "America/New_York",
                })?.toISOString(),
            );
        }
    });

    it("returns undefined before the anchor or for a step that does not move", () => {
        expect(
            getBillingPeriod({
                anchor: "2026-01-31T00:00:00Z",
                date: "2026-01-30T00:00:00Z",
                every: { months: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getBillingPeriod({
                anchor: "2026-01-31T00:00:00Z",
                date: "2026-02-01T00:00:00Z",
                every: { months: 0 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getBillingPeriod({
                anchor: "2026-01-31T00:00:00Z",
                date: "2026-02-01T00:00:00Z",
                every: { months: 1 },
                timeZone: "Not/AZone",
            }),
        ).toBeUndefined();
    });
});

describe("getBillingPeriod period index past exact counting", () => {
    const anchor = new Date(-8.64e15);
    const every = { milliseconds: 1 };

    it("returns undefined instead of searching forever", () => {
        expect(
            getBillingPeriod({
                anchor,
                every,
                date: new Date(1e15),
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("still counts the largest exact indexes", () => {
        expect(
            getBillingPeriod({
                anchor,
                every,
                date: new Date(-8.64e15 + 9_007_199_254_740_000),
                timeZone: "UTC",
            })?.index,
        ).toBe(9_007_199_254_740_000);
    });
});

describe("getBillingPeriod across a clock change", () => {
    it("keeps the wall clock for a day and the length for 24 hours", () => {
        const period = {
            anchor: "2026-03-07T12:00:00-05:00",
            date: "2026-03-09T00:00:00Z",
            timeZone: "America/New_York",
        };
        expect(
            getBillingPeriod({
                ...period,
                every: { days: 1 },
            })?.start.toISOString(),
        ).toBe("2026-03-08T16:00:00.000Z");
        expect(
            getBillingPeriod({
                ...period,
                every: { hours: 24 },
            })?.start.toISOString(),
        ).toBe("2026-03-08T17:00:00.000Z");
    });
});
