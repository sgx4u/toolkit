import { describe, expect, it } from "vitest";
import { startOfUnit } from "../start-of-unit/start-of-unit.js";
import { toDate } from "../to-date/to-date.js";
import { bucketDatesByUnit } from "./bucket-dates-by-unit.js";

function iso(date: Date): string {
    return date.toISOString();
}

describe("bucketDatesByUnit", () => {
    it("matches the documented examples", () => {
        expect(
            bucketDatesByUnit({
                dates: [
                    "2026-01-01T08:00:00Z",
                    "2026-01-03T18:00:00Z",
                    "2026-01-01T20:00:00Z",
                ],
                unit: "day",
                timeZone: "UTC",
            })?.map((bucket) => [iso(bucket.start), bucket.items.length]),
        ).toEqual([
            ["2026-01-01T00:00:00.000Z", 2],
            ["2026-01-02T00:00:00.000Z", 0],
            ["2026-01-03T00:00:00.000Z", 1],
        ]);
        expect(
            bucketDatesByUnit({
                dates: [
                    { at: "2026-01-02T12:00:00Z" },
                    { at: "2026-01-01T12:00:00Z" },
                ],
                unit: "day",
                timeZone: "UTC",
                getDate: (item) => item.at,
            })?.map((bucket) => bucket.items.map((item) => item.at)),
        ).toEqual([["2026-01-01T12:00:00Z"], ["2026-01-02T12:00:00Z"]]);
    });

    it("keeps input order and copies date items", () => {
        const first = new Date("2026-01-01T20:00:00Z");
        const second = new Date("2026-01-01T08:00:00Z");
        const buckets = bucketDatesByUnit({
            dates: [first, second],
            unit: "day",
            timeZone: "UTC",
        });

        expect(buckets).toHaveLength(1);
        expect(buckets?.[0]?.items.map(iso)).toEqual([
            "2026-01-01T20:00:00.000Z",
            "2026-01-01T08:00:00.000Z",
        ]);
        expect(buckets?.[0]?.items[0]).not.toBe(first);
        expect(buckets?.[0]?.end.toISOString()).toBe(
            "2026-01-02T00:00:00.000Z",
        );
    });

    it("skips invalid dates and returns an empty list when none remain", () => {
        expect(
            bucketDatesByUnit({
                dates: ["2024-02-30", "2026-01-02T00:00:00Z", "nope"],
                unit: "day",
                timeZone: "UTC",
            })?.map((bucket) => bucket.items.map(iso)),
        ).toEqual([["2026-01-02T00:00:00.000Z"]]);
        expect(
            bucketDatesByUnit({
                dates: ["2024-02-30"],
                unit: "day",
                timeZone: "UTC",
            }),
        ).toEqual([]);
        expect(
            bucketDatesByUnit({ dates: [], unit: "day", timeZone: "UTC" }),
        ).toEqual([]);
    });

    it("covers an interval and leaves dates outside it out", () => {
        const buckets = bucketDatesByUnit({
            dates: [
                "2026-01-01T08:00:00Z",
                "2026-01-01T12:00:00Z",
                "2026-01-03T00:00:00Z",
            ],
            unit: "day",
            timeZone: "UTC",
            interval: {
                start: "2026-01-01T10:00:00Z",
                end: "2026-01-03T00:00:00Z",
            },
        });

        expect(
            buckets?.map((bucket) => [
                iso(bucket.start),
                iso(bucket.end),
                bucket.items.map(iso),
            ]),
        ).toEqual([
            [
                "2026-01-01T00:00:00.000Z",
                "2026-01-02T00:00:00.000Z",
                ["2026-01-01T12:00:00.000Z"],
            ],
            ["2026-01-02T00:00:00.000Z", "2026-01-03T00:00:00.000Z", []],
        ]);
        expect(
            bucketDatesByUnit({
                dates: ["2026-01-01T12:00:00Z"],
                unit: "day",
                timeZone: "UTC",
                interval: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-01-01T00:00:00Z",
                },
            }),
        ).toEqual([]);
    });

    it("uses weekStartsOn and daylight-saving starts", () => {
        expect(
            bucketDatesByUnit({
                dates: ["2026-11-26T15:45:00Z"],
                unit: "week",
                timeZone: "UTC",
                weekStartsOn: 1,
            })?.[0]?.start.toISOString(),
        ).toBe("2026-11-23T00:00:00.000Z");
        expect(
            bucketDatesByUnit({
                dates: ["2024-09-08T12:00:00Z"],
                unit: "day",
                timeZone: "America/Santiago",
            })?.[0]?.start.toISOString(),
        ).toBe("2024-09-08T04:00:00.000Z");
        expect(
            bucketDatesByUnit({
                dates: [
                    "2011-12-29T12:00:00-10:00",
                    "2011-12-31T12:00:00+14:00",
                ],
                unit: "day",
                timeZone: "Pacific/Apia",
            })?.map((bucket) => iso(bucket.start)),
        ).toEqual([
            startOfUnit({
                date: "2011-12-29T12:00:00-10:00",
                unit: "day",
                timeZone: "Pacific/Apia",
            })?.toISOString(),
            startOfUnit({
                date: "2011-12-31T12:00:00+14:00",
                unit: "day",
                timeZone: "Pacific/Apia",
            })?.toISOString(),
        ]);
    });

    it("returns undefined for an unusable zone, a bad interval, or too many buckets", () => {
        expect(
            bucketDatesByUnit({
                dates: ["2026-01-01T00:00:00Z"],
                unit: "day",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            bucketDatesByUnit({
                dates: ["2026-01-01T00:00:00Z"],
                unit: "day",
                timeZone: "UTC",
                interval: {
                    start: "2026-01-03T00:00:00Z",
                    end: "2026-01-01T00:00:00Z",
                },
            }),
        ).toBeUndefined();
        expect(
            bucketDatesByUnit({
                dates: [0, 100_000],
                unit: "millisecond",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            bucketDatesByUnit({
                dates: [0, 99_999],
                unit: "millisecond",
                timeZone: "UTC",
            }),
        ).toHaveLength(100_000);
    });

    it("does not mutate frozen input", () => {
        const dates = Object.freeze([
            new Date("2026-01-03T00:00:00Z"),
            new Date("2026-01-01T00:00:00Z"),
        ]);
        const times = dates.map((date) => date.getTime());
        const interval = Object.freeze({
            start: "2026-01-01T00:00:00Z",
            end: "2026-01-04T00:00:00Z",
        });

        bucketDatesByUnit({
            dates,
            unit: "day",
            timeZone: "UTC",
            interval,
        });

        expect(dates.map((date) => date.getTime())).toEqual(times);
        expect(interval).toEqual({
            start: "2026-01-01T00:00:00Z",
            end: "2026-01-04T00:00:00Z",
        });
    });

    it("matches a brute-force grouping on random dates", () => {
        let seed = 20260101;
        const next = () => {
            seed = (seed * 1_664_525 + 1_013_904_223) >>> 0;
            return seed;
        };

        for (let trial = 0; trial < 30; trial += 1) {
            const dates: string[] = [];
            const count = 4 + (next() % 10);
            for (let index = 0; index < count; index += 1) {
                const day = 1 + (next() % 10);
                const hour = next() % 24;
                dates.push(
                    `2026-01-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00Z`,
                );
            }
            if (trial % 3 === 0) dates.push("2024-02-30");

            const actual = bucketDatesByUnit({
                dates,
                unit: "day",
                timeZone: "UTC",
            });
            const expected = bruteBuckets({ dates, timeZone: "UTC" });
            expect(
                actual?.map((bucket) => [
                    iso(bucket.start),
                    iso(bucket.end),
                    bucket.items.map(iso),
                ]),
            ).toEqual(expected);
        }
    });
});

/** Groups valid dates by calendar day, filling empty days in between. */
function bruteBuckets({
    dates,
    timeZone,
}: {
    dates: readonly string[];
    timeZone: string;
}): [string, string, string[]][] {
    const valid = dates
        .map((value) => toDate({ date: value, timeZone })?.getTime())
        .filter((instant): instant is number => instant !== undefined);
    if (valid.length === 0) return [];

    const earliest = Math.min(...valid);
    const latest = Math.max(...valid);
    const first = startOfUnit({
        date: earliest,
        unit: "day",
        timeZone,
    })!.getTime();
    const last = startOfUnit({
        date: latest,
        unit: "day",
        timeZone,
    })!.getTime();
    const buckets: [string, string, string[]][] = [];
    for (let start = first; start <= last; start += 86_400_000) {
        const end = start + 86_400_000;
        const items = dates
            .filter((value) => {
                const instant = toDate({ date: value, timeZone })?.getTime();
                return (
                    instant !== undefined && instant >= start && instant < end
                );
            })
            .map((value) => toDate({ date: value, timeZone })!.toISOString());
        buckets.push([
            new Date(start).toISOString(),
            new Date(end).toISOString(),
            items,
        ]);
    }

    return buckets;
}
