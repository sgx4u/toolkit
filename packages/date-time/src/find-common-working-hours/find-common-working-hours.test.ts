import { describe, expect, it } from "vitest";
import { isOpenAt } from "../is-open-at/is-open-at.js";
import { findCommonWorkingHours } from "./find-common-working-hours.js";

const weekdayHours = {
    hours: {
        1: [{ start: "09:00", end: "17:00" }],
        2: [{ start: "09:00", end: "17:00" }],
        3: [{ start: "09:00", end: "17:00" }],
        4: [{ start: "09:00", end: "17:00" }],
        5: [{ start: "09:00", end: "17:00" }],
    },
} as const;

describe("findCommonWorkingHours", () => {
    it("returns the overlap of two Thursday schedules", () => {
        const hours = findCommonWorkingHours({
            participants: [
                {
                    timeZone: "UTC",
                    schedule: {
                        hours: { 4: [{ start: "09:00", end: "17:00" }] },
                    },
                },
                {
                    timeZone: "UTC",
                    schedule: {
                        hours: { 4: [{ start: "13:00", end: "18:00" }] },
                    },
                },
            ],
            within: {
                start: "2026-11-26T00:00:00Z",
                end: "2026-11-27T00:00:00Z",
            },
            timeZone: "UTC",
        });
        expect(hours).toHaveLength(1);
        expect(hours?.[0]?.start.toISOString()).toBe(
            "2026-11-26T13:00:00.000Z",
        );
        expect(hours?.[0]?.end.toISOString()).toBe("2026-11-26T17:00:00.000Z");
    });

    it("returns within itself when there are no participants", () => {
        const hours = findCommonWorkingHours({
            participants: [],
            within: {
                start: "2026-11-26T00:00:00Z",
                end: "2026-11-27T00:00:00Z",
            },
            timeZone: "UTC",
        });
        expect(hours).toHaveLength(1);
        expect(hours?.[0]?.start.toISOString()).toBe(
            "2026-11-26T00:00:00.000Z",
        );
        expect(hours?.[0]?.end.toISOString()).toBe("2026-11-27T00:00:00.000Z");
    });

    it("keeps an overnight range that continues past midnight", () => {
        const hours = findCommonWorkingHours({
            participants: [
                {
                    timeZone: "UTC",
                    schedule: {
                        hours: { 4: [{ start: "22:00", end: "02:00" }] },
                    },
                },
            ],
            within: {
                start: "2026-11-26T21:00:00Z",
                end: "2026-11-27T03:00:00Z",
            },
            timeZone: "UTC",
        });
        expect(hours?.[0]?.start.toISOString()).toBe(
            "2026-11-26T22:00:00.000Z",
        );
        expect(hours?.[0]?.end.toISOString()).toBe("2026-11-27T02:00:00.000Z");
    });

    it.each([
        [60, 1],
        [61, 0],
    ])("compares the stretch of an hour with %s minutes", (minutes, count) => {
        const hours = findCommonWorkingHours({
            participants: [
                {
                    timeZone: "UTC",
                    schedule: {
                        hours: { 4: [{ start: "09:00", end: "10:00" }] },
                    },
                },
            ],
            within: {
                start: "2026-11-26T00:00:00Z",
                end: "2026-11-27T00:00:00Z",
            },
            shortest: { minutes },
            timeZone: "UTC",
        });
        expect(hours).toHaveLength(count);
    });

    it("matches minute-by-minute checks across clock changes on different dates", () => {
        const participants = [
            { timeZone: "America/New_York", schedule: weekdayHours },
            { timeZone: "Europe/London", schedule: weekdayHours },
        ];
        const within = {
            start: "2026-03-06T00:00:00Z",
            end: "2026-03-31T00:00:00Z",
        };
        const hours =
            findCommonWorkingHours({
                participants,
                within,
                timeZone: "UTC",
            }) ?? [];
        const brute = minuteCommon({ participants, within });
        expect(
            hours.map((interval) => [
                interval.start.getTime(),
                interval.end.getTime(),
            ]),
        ).toEqual(brute);
    });

    it("joins hours that continue from one day into the next", () => {
        const always = [{ start: "00:00", end: "00:00" }];
        const participant = {
            timeZone: "Asia/Kolkata",
            schedule: {
                hours: Object.fromEntries(
                    [1, 2, 3, 4, 5, 6, 7].map((day) => [day, always]),
                ),
            },
        };

        expect(
            findCommonWorkingHours({
                participants: [participant, participant],
                within: { start: "2026-01-01", end: "2027-01-02" },
                timeZone: "UTC",
            }),
        ).toEqual([
            {
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2027-01-02T00:00:00Z"),
            },
        ]);
    });

    it("reads a closure at the very end of the longest window", () => {
        const always = [{ start: "00:00", end: "00:00" }];

        expect(
            findCommonWorkingHours({
                participants: [
                    {
                        timeZone: "Pacific/Kiritimati",
                        schedule: {
                            hours: Object.fromEntries(
                                [1, 2, 3, 4, 5, 6, 7].map((day) => [
                                    day,
                                    always,
                                ]),
                            ),
                            closures: [{ year: 2027, month: 1, day: 3 }],
                        },
                    },
                ],
                within: {
                    start: "2026-01-01T12:00:00Z",
                    end: "2027-01-03T10:00:00Z",
                },
                timeZone: "Etc/GMT+12",
            }),
        ).toEqual([
            {
                start: new Date("2026-01-01T12:00:00Z"),
                end: new Date("2027-01-02T10:00:00Z"),
            },
        ]);
    });

    it("leaves out the closures of each participant", () => {
        const holiday = {
            ...weekdayHours,
            closures: [{ year: 2026, month: 11, day: 26 }],
        };

        expect(
            findCommonWorkingHours({
                participants: [
                    { timeZone: "UTC", schedule: weekdayHours },
                    { timeZone: "UTC", schedule: holiday },
                ],
                within: { start: "2026-11-26", end: "2026-11-28" },
                timeZone: "UTC",
            }),
        ).toEqual([
            {
                start: new Date("2026-11-27T09:00:00Z"),
                end: new Date("2026-11-27T17:00:00Z"),
            },
        ]);
    });

    it("returns an empty list when within is empty", () => {
        expect(
            findCommonWorkingHours({
                participants: [],
                within: {
                    start: "2026-11-26T00:00:00Z",
                    end: "2026-11-26T00:00:00Z",
                },
                timeZone: "UTC",
            }),
        ).toEqual([]);
    });

    it("returns undefined for a window longer than 366 days", () => {
        expect(
            findCommonWorkingHours({
                participants: [{ timeZone: "UTC", schedule: weekdayHours }],
                within: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2027-01-03T00:00:00Z",
                },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when shortest does not move forward", () => {
        expect(
            findCommonWorkingHours({
                participants: [{ timeZone: "UTC", schedule: weekdayHours }],
                within: {
                    start: "2026-11-26T00:00:00Z",
                    end: "2026-11-27T00:00:00Z",
                },
                shortest: { hours: 0 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for an unusable schedule", () => {
        expect(
            findCommonWorkingHours({
                participants: [
                    {
                        timeZone: "UTC",
                        schedule: {
                            hours: { 4: [{ start: "25:00", end: "17:00" }] },
                        },
                    },
                ],
                within: {
                    start: "2026-11-26T00:00:00Z",
                    end: "2026-11-27T00:00:00Z",
                },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

/** Common open minutes of every participant, merged into intervals. */
function minuteCommon({
    participants,
    within,
}: {
    participants: readonly {
        timeZone: string;
        schedule: typeof weekdayHours;
    }[];
    within: { start: string; end: string };
}): [number, number][] {
    const start = Date.parse(within.start);
    const end = Date.parse(within.end);
    const stretches: [number, number][] = [];
    let openStart: number | undefined;
    for (let time = start; time < end; time += 60_000) {
        const open = participants.every((participant) =>
            isOpenAt({
                date: time,
                schedule: participant.schedule,
                timeZone: participant.timeZone,
            }),
        );
        if (open) {
            if (openStart === undefined) openStart = time;
        } else if (openStart !== undefined) {
            stretches.push([openStart, time]);
            openStart = undefined;
        }
    }
    if (openStart !== undefined) stretches.push([openStart, end]);

    return stretches;
}

describe("findCommonWorkingHours undefined weekdays", () => {
    it("treats a weekday that is undefined as closed", () => {
        const schedule = {
            hours: {
                4: [{ start: "09:00", end: "17:00" }],
                // A caller without `exactOptionalPropertyTypes` can pass this.
                6: undefined as unknown as [],
            },
        };

        const result = findCommonWorkingHours({
            participants: [{ timeZone: "UTC", schedule }],
            within: {
                start: new Date("2026-11-26T00:00:00Z"),
                end: new Date("2026-11-27T00:00:00Z"),
            },
        });

        expect(result).toHaveLength(1);
    });
});
