import { describe, expect, it } from "vitest";
import { findAvailableSlots } from "./find-available-slots.js";

describe("findAvailableSlots", () => {
    it("skips a busy block and stays inside a daily window", () => {
        const slots = findAvailableSlots({
            busy: [{ start: new Date(10), end: new Date(20) }],
            within: { start: new Date(0), end: new Date(40) },
            slotDuration: { milliseconds: 10 },
            timeZone: "UTC",
        });
        expect(
            (slots ?? []).map((slot) => [
                slot.start.getTime(),
                slot.end.getTime(),
            ]),
        ).toEqual([
            [0, 10],
            [20, 30],
            [30, 40],
        ]);
        const windowed = findAvailableSlots({
            busy: [],
            within: {
                start: new Date("2026-11-26T08:00:00Z"),
                end: new Date("2026-11-26T18:00:00Z"),
            },
            slotDuration: { hours: 1 },
            dailyWindow: { start: "09:00", end: "17:00" },
            timeZone: "UTC",
        });
        expect(windowed).toBeDefined();
        expect(windowed?.[0]?.start.toISOString()).toBe(
            "2026-11-26T09:00:00.000Z",
        );
        expect(windowed?.at(-1)?.end.toISOString()).toBe(
            "2026-11-26T17:00:00.000Z",
        );
    });

    it("matches the documented examples", () => {
        expect(
            findAvailableSlots({
                busy: [{ start: new Date(10), end: new Date(20) }],
                within: { start: new Date(0), end: new Date(40) },
                slotDuration: { milliseconds: 10 },
                timeZone: "UTC",
            })?.map((slot) => [slot.start.getTime(), slot.end.getTime()]),
        ).toEqual([
            [0, 10],
            [20, 30],
            [30, 40],
        ]);
        expect(
            findAvailableSlots({
                busy: [],
                within: {
                    start: new Date("2026-11-26T08:00:00Z"),
                    end: new Date("2026-11-26T18:00:00Z"),
                },
                slotDuration: { hours: 1 },
                dailyWindow: { start: "09:00", end: "17:00" },
                timeZone: "UTC",
            })?.[0]?.start.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
    });
});

describe("findAvailableSlots invalid input and window shapes", () => {
    const within = {
        start: new Date("2026-11-26T00:00:00Z"),
        end: new Date("2026-11-26T02:00:00Z"),
    };

    it.each([
        {
            scenario: "within is not an interval",
            callArguments: {
                busy: [],
                within: "nope" as never,
                slotDuration: { hours: 1 },
            },
        },
        {
            scenario: "slotDuration is not a duration",
            callArguments: {
                busy: [],
                within,
                slotDuration: "nope" as never,
            },
        },
        {
            scenario: "step is not a duration",
            callArguments: {
                busy: [],
                within,
                slotDuration: { hours: 1 },
                step: "nope" as never,
            },
        },
    ])("returns undefined when $scenario", ({ callArguments }) => {
        expect(
            findAvailableSlots({ ...callArguments, timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it.each([
        { scenario: "start", dailyWindow: { start: "nope", end: "17:00" } },
        { scenario: "end", dailyWindow: { start: "09:00", end: "nope" } },
    ])(
        "returns undefined when dailyWindow has an unparsable $scenario bound",
        ({ dailyWindow }) => {
            expect(
                findAvailableSlots({
                    busy: [],
                    within,
                    slotDuration: { hours: 1 },
                    dailyWindow,
                    timeZone: "UTC",
                }),
            ).toBeUndefined();
        },
    );

    it("returns undefined when the slot duration does not move time forward", () => {
        expect(
            findAvailableSlots({
                busy: [],
                within,
                slotDuration: { milliseconds: 0 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when the step does not move time forward", () => {
        expect(
            findAvailableSlots({
                busy: [],
                within,
                slotDuration: { hours: 1 },
                step: { milliseconds: 0 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when the result would exceed one hundred thousand slots", () => {
        expect(
            findAvailableSlots({
                busy: [],
                within: { start: new Date(0), end: new Date(100_002) },
                slotDuration: { milliseconds: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("accepts clock objects as daily window bounds", () => {
        const slots = findAvailableSlots({
            busy: [],
            within: {
                start: new Date("2026-11-26T08:00:00Z"),
                end: new Date("2026-11-26T12:00:00Z"),
            },
            slotDuration: { hours: 1 },
            dailyWindow: {
                start: { hour: 9, minute: 0, second: 0, millisecond: 0 },
                end: { hour: 11, minute: 0, second: 0, millisecond: 0 },
            },
            timeZone: "UTC",
        });
        expect(slots?.map((slot) => slot.start.toISOString())).toEqual([
            "2026-11-26T09:00:00.000Z",
            "2026-11-26T10:00:00.000Z",
        ]);
    });

    it("rejects slots that start early, end late, or cross midnight in a daytime window", () => {
        const slots = findAvailableSlots({
            busy: [],
            within: {
                start: new Date("2026-11-26T00:00:00Z"),
                end: new Date("2026-11-27T00:00:00Z"),
            },
            slotDuration: { hours: 2 },
            step: { hours: 1 },
            dailyWindow: { start: "09:00", end: "17:00" },
            timeZone: "UTC",
        });
        expect(
            slots?.map((slot) => slot.start.toISOString().slice(11, 13)),
        ).toEqual(["09", "10", "11", "12", "13", "14", "15"]);
    });

    it("keeps slots inside a window that wraps past midnight", () => {
        const slots = findAvailableSlots({
            busy: [],
            within: {
                start: new Date("2026-11-26T20:00:00Z"),
                end: new Date("2026-11-27T08:00:00Z"),
            },
            slotDuration: { hours: 1 },
            dailyWindow: { start: "22:00", end: "06:00" },
            timeZone: "UTC",
        });
        expect(slots).toHaveLength(8);
        expect(slots?.[0]?.start.toISOString()).toBe(
            "2026-11-26T22:00:00.000Z",
        );
        expect(slots?.at(-1)?.end.toISOString()).toBe(
            "2026-11-27T06:00:00.000Z",
        );
    });

    it("rejects a slot that starts after a repeated window", () => {
        const slots = findAvailableSlots({
            busy: [],
            within: {
                start: new Date("2024-11-03T05:40:00.000Z"),
                end: new Date("2024-11-03T06:40:00.000Z"),
            },
            slotDuration: { minutes: 20 },
            step: { minutes: 10 },
            dailyWindow: { start: "01:00", end: "01:30" },
            timeZone: "America/New_York",
        });
        expect(
            (slots ?? []).some(
                (slot) =>
                    slot.start.toISOString() === "2024-11-03T05:40:00.000Z",
            ),
        ).toBe(false);
    });

    it("rejects a slot that starts inside but ends outside a wrapping window", () => {
        const slots = findAvailableSlots({
            busy: [],
            within: {
                start: new Date("2026-11-27T05:00:00Z"),
                end: new Date("2026-11-27T07:00:00Z"),
            },
            slotDuration: { hours: 2 },
            dailyWindow: { start: "22:00", end: "06:00" },
            timeZone: "UTC",
        });
        expect(slots).toEqual([]);
    });
});

describe("findAvailableSlots empty busy intervals, windows, and zones", () => {
    const starts = (slots: ReturnType<typeof findAvailableSlots>): number[] =>
        (slots ?? []).map((slot) => slot.start.getTime());

    it("is not blocked by an empty busy interval", () => {
        expect(
            starts(
                findAvailableSlots({
                    busy: [{ start: new Date(5), end: new Date(5) }],
                    within: { start: new Date(0), end: new Date(20) },
                    slotDuration: { milliseconds: 10 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([0, 10]);
    });

    it("never lets a slot cover the closed hours of an overnight window", () => {
        const slots = findAvailableSlots({
            busy: [],
            within: {
                start: "2026-01-01T00:00:00Z",
                end: "2026-01-03T00:00:00Z",
            },
            slotDuration: { hours: 22 },
            step: { hours: 1 },
            dailyWindow: { start: "22:00", end: "06:00" },
            timeZone: "UTC",
        });

        expect(slots).toEqual([]);
        expect(
            findAvailableSlots({
                busy: [],
                within: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-01-02T12:00:00Z",
                },
                slotDuration: { hours: 8 },
                step: { hours: 1 },
                dailyWindow: { start: "22:00", end: "06:00" },
                timeZone: "UTC",
            })?.map((slot) => slot.start.toISOString()),
        ).toEqual(["2026-01-01T22:00:00.000Z"]);
    });

    it("reads date-only strings in the given zone", () => {
        expect(
            findAvailableSlots({
                busy: [{ start: "2026-01-01", end: "2026-01-02" }],
                within: { start: "2026-01-01", end: "2026-01-03" },
                slotDuration: { days: 1 },
                timeZone: "Asia/Tokyo",
            })?.map((slot) => slot.start.toISOString()),
        ).toEqual(["2026-01-01T15:00:00.000Z"]);
    });

    it("answers a huge range without walking every step", () => {
        expect(
            findAvailableSlots({
                busy: [],
                within: { start: 0, end: 8.64e15 },
                slotDuration: { hours: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            findAvailableSlots({
                busy: [{ start: 0, end: 8.64e15 }],
                within: { start: 0, end: 8.64e15 },
                slotDuration: { minutes: 1 },
                timeZone: "UTC",
            }),
        ).toEqual([]);
    });

    it("returns undefined for an unusable zone", () => {
        expect(
            findAvailableSlots({
                busy: [],
                within: { start: new Date(0), end: new Date(10) },
                slotDuration: { milliseconds: 1 },
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });
});

describe("findAvailableSlots at the edges", () => {
    const starts = (slots: readonly { start: Date }[] | undefined): string[] =>
        (slots ?? []).map((slot) => slot.start.toISOString());

    it("returns one slot for a day that the zone skips whole", () => {
        expect(
            starts(
                findAvailableSlots({
                    busy: [],
                    within: { start: "2011-12-29", end: "2012-01-02" },
                    slotDuration: { hours: 2 },
                    step: { days: 1 },
                    timeZone: "Pacific/Apia",
                }),
            ),
        ).toEqual([
            "2011-12-29T10:00:00.000Z",
            "2011-12-30T10:00:00.000Z",
            "2011-12-31T10:00:00.000Z",
        ]);
    });

    it("has no slot on the day a clock change removes the daily window", () => {
        expect(
            starts(
                findAvailableSlots({
                    busy: [],
                    within: { start: "2026-03-07", end: "2026-03-10" },
                    slotDuration: { hours: 1 },
                    dailyWindow: { start: "02:00", end: "03:00" },
                    timeZone: "America/New_York",
                }),
            ),
        ).toEqual(["2026-03-07T07:00:00.000Z", "2026-03-09T06:00:00.000Z"]);
    });

    it("keeps a weekly step on its weekday after a long busy time", () => {
        expect(
            starts(
                findAvailableSlots({
                    busy: [{ start: "2026-01-08", end: "2026-02-10" }],
                    within: { start: "2026-01-01", end: "2026-02-20" },
                    slotDuration: { hours: 1 },
                    step: { weeks: 1 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([
            "2026-01-01T00:00:00.000Z",
            "2026-02-12T00:00:00.000Z",
            "2026-02-19T00:00:00.000Z",
        ]);
    });

    it("returns undefined when the search would take more than one hundred thousand steps", () => {
        expect(
            findAvailableSlots({
                busy: [],
                within: { start: "2000-01-01", end: "2400-01-01" },
                slotDuration: { hours: 2 },
                dailyWindow: { start: "09:00", end: "10:00" },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("findAvailableSlots with a null step", () => {
    it("returns undefined instead of using the slot length", () => {
        expect(
            findAvailableSlots({
                busy: [],
                within: {
                    start: new Date("2026-11-26T09:00:00Z"),
                    end: new Date("2026-11-26T11:00:00Z"),
                },
                slotDuration: { hours: 1 },
                step: null as never,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("does not mutate frozen inputs", () => {
        const busyStart = new Date(10);
        const busyEnd = new Date(20);
        const withinStart = new Date(0);
        const withinEnd = new Date(40);
        const busy = Object.freeze([
            Object.freeze({ start: busyStart, end: busyEnd }),
        ]);
        const within = Object.freeze({ start: withinStart, end: withinEnd });
        const slotDuration = Object.freeze({ milliseconds: 10 });
        const input = Object.freeze({
            busy,
            within,
            slotDuration,
            timeZone: "UTC",
        });

        findAvailableSlots(input);

        expect(busyStart.getTime()).toBe(10);
        expect(withinEnd.getTime()).toBe(40);
        expect(slotDuration).toEqual({ milliseconds: 10 });
    });
});

describe("findAvailableSlots step index past exact counting", () => {
    it("returns undefined instead of missing a slot", () => {
        const start = -8.64e15;
        const free = start + 2 ** 53 + 2;

        expect(
            findAvailableSlots({
                busy: [{ start: new Date(start), end: new Date(free) }],
                within: { start: new Date(start), end: new Date(free + 2) },
                slotDuration: { milliseconds: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});
