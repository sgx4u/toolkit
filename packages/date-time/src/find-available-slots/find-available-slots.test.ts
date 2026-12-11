import { describe, expect, it } from "vitest";
import { findAvailableSlots } from "../index.js";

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
        expect(windowed![0]?.start.toISOString()).toBe(
            "2026-11-26T09:00:00.000Z",
        );
        expect(windowed!.at(-1)?.end.toISOString()).toBe(
            "2026-11-26T17:00:00.000Z",
        );
    });
});

describe("findAvailableSlots invalid input and window shapes", () => {
    const within = {
        start: new Date("2026-11-26T00:00:00Z"),
        end: new Date("2026-11-26T02:00:00Z"),
    };

    it.each([
        {
            scenario: "busy is not an array",
            callArguments: {
                busy: "nope" as never,
                within,
                slotDuration: { hours: 1 },
            },
        },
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
        {
            scenario: "dailyWindow has an unparsable bound",
            callArguments: {
                busy: [],
                within,
                slotDuration: { hours: 1 },
                dailyWindow: { start: "nope", end: "17:00" },
            },
        },
        {
            scenario: "dailyWindow has an unparsable end bound",
            callArguments: {
                busy: [],
                within,
                slotDuration: { hours: 1 },
                dailyWindow: { start: "09:00", end: "nope" },
            },
        },
    ])("returns undefined when $scenario", ({ callArguments }) => {
        expect(
            findAvailableSlots({ ...callArguments, timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("throws when the slot duration does not move time forward", () => {
        expect(() =>
            findAvailableSlots({
                busy: [],
                within,
                slotDuration: { milliseconds: 0 },
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });

    it("throws when the step does not move time forward", () => {
        expect(() =>
            findAvailableSlots({
                busy: [],
                within,
                slotDuration: { hours: 1 },
                step: { milliseconds: 0 },
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });

    it("throws when the result would exceed one hundred thousand slots", () => {
        expect(() =>
            findAvailableSlots({
                busy: [],
                within: { start: new Date(0), end: new Date(100_002) },
                slotDuration: { milliseconds: 1 },
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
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
