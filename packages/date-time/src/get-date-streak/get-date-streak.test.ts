import { describe, expect, it } from "vitest";
import { createDayClock } from "../utils/civil-day.util.js";
import { weekdayOfDay } from "../utils/gregorian.util.js";
import { skippedDaysOf } from "../utils/skipped-days.util.js";
import { getDateStreak } from "./get-date-streak.js";
import type { WeekdayType } from "../types/time.type.js";

describe("getDateStreak", () => {
    it("counts consecutive calendar days once each", () => {
        const streak = getDateStreak({
            dates: [
                "2026-11-24T12:00:00Z",
                "2026-11-25T08:00:00Z",
                "2026-11-25T21:00:00Z",
                "2026-11-26T18:00:00Z",
            ],
            date: "2026-11-26T20:00:00Z",
            timeZone: "UTC",
        });

        expect(streak?.current).toEqual({
            length: 3,
            start: new Date("2026-11-24T00:00:00.000Z"),
            end: new Date("2026-11-26T00:00:00.000Z"),
        });
        expect(streak?.longest?.length).toBe(3);
    });

    it("keeps the streak alive on the day after the last activity", () => {
        const streak = getDateStreak({
            dates: ["2026-11-24T12:00:00Z", "2026-11-25T12:00:00Z"],
            date: "2026-11-26T08:00:00Z",
            timeZone: "UTC",
        });

        expect(streak?.current?.length).toBe(2);
        expect(streak?.current?.end.toISOString()).toBe(
            "2026-11-25T00:00:00.000Z",
        );
    });

    it("breaks the current streak after a missed day", () => {
        const streak = getDateStreak({
            dates: [
                "2026-11-20T12:00:00Z",
                "2026-11-21T12:00:00Z",
                "2026-11-22T12:00:00Z",
            ],
            date: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
        });

        expect(streak?.current).toBeUndefined();
        expect(streak?.longest?.length).toBe(3);
    });

    it("lets rest days join a weekday-only habit", () => {
        const streak = getDateStreak({
            dates: ["2026-11-20T12:00:00Z", "2026-11-23T12:00:00Z"],
            date: "2026-11-23T18:00:00Z",
            timeZone: "UTC",
            restDays: [6, 7],
        });

        expect(streak?.current).toEqual({
            length: 2,
            start: new Date("2026-11-20T00:00:00.000Z"),
            end: new Date("2026-11-23T00:00:00.000Z"),
        });
    });

    it("keeps a weekday streak alive across a rest day", () => {
        const streak = getDateStreak({
            dates: ["2026-11-20T12:00:00Z"],
            date: "2026-11-21T12:00:00Z",
            timeZone: "UTC",
            restDays: [6, 7],
        });

        expect(streak?.current?.length).toBe(1);
        expect(streak?.current?.end.toISOString()).toBe(
            "2026-11-20T00:00:00.000Z",
        );
    });

    it("ignores activity after date and on rest days", () => {
        const streak = getDateStreak({
            dates: [
                "2026-11-20T12:00:00Z",
                "2026-11-21T12:00:00Z",
                "2026-11-23T18:00:00Z",
            ],
            date: "2026-11-23T12:00:00Z",
            timeZone: "UTC",
            restDays: [6, 7],
        });

        expect(streak?.current?.length).toBe(1);
        expect(streak?.longest?.length).toBe(1);
    });

    it("keeps a run across a clock change", () => {
        const streak = getDateStreak({
            dates: ["2024-03-09T17:00:00Z", "2024-03-10T16:00:00Z"],
            date: "2024-03-10T20:00:00Z",
            timeZone: "America/New_York",
        });

        expect(streak?.current?.length).toBe(2);
        expect(streak?.current?.start.toISOString()).toBe(
            "2024-03-09T05:00:00.000Z",
        );
        expect(streak?.current?.end.toISOString()).toBe(
            "2024-03-10T05:00:00.000Z",
        );
    });

    it("keeps a run across Samoa's skipped day", () => {
        const streak = getDateStreak({
            dates: ["2011-12-29T12:00:00Z", "2011-12-30T12:00:00Z"],
            date: "2011-12-31T00:00:00Z",
            timeZone: "Pacific/Apia",
        });

        expect(streak?.current?.length).toBe(2);
        expect(streak?.current?.start.toISOString()).toBe(
            "2011-12-29T10:00:00.000Z",
        );
        expect(streak?.current?.end.toISOString()).toBe(
            "2011-12-30T10:00:00.000Z",
        );
    });

    it("returns empty streaks for no activity", () => {
        expect(
            getDateStreak({
                dates: [],
                date: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ current: undefined, longest: undefined });
    });

    it("returns undefined for unusable input", () => {
        expect(
            getDateStreak({
                dates: ["2024-02-30"],
                date: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getDateStreak({
                dates: ["2026-11-26T12:00:00Z"],
                date: "2026-11-26T12:00:00Z",
                timeZone: "Not/AZone",
            }),
        ).toBeUndefined();
    });

    it("does not mutate frozen input", () => {
        const dates = Object.freeze([
            new Date("2026-11-26T12:00:00Z"),
            new Date("2026-11-25T12:00:00Z"),
        ]);
        const times = dates.map((value) => value.getTime());

        getDateStreak({
            dates,
            date: "2026-11-26T18:00:00Z",
            timeZone: "UTC",
        });

        expect(dates.map((value) => value.getTime())).toEqual(times);
    });

    it("matches a day-by-day walk on random activity", () => {
        let seed = 20261126;
        const next = () => {
            seed = (seed * 1_664_525 + 1_013_904_223) >>> 0;
            return seed;
        };

        for (let trial = 0; trial < 40; trial += 1) {
            const dates: string[] = [];
            const count = 8 + (next() % 12);
            for (let index = 0; index < count; index += 1) {
                const day = 1 + (next() % 28);
                const hour = next() % 24;
                dates.push(
                    `2026-11-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00Z`,
                );
            }
            const date = "2026-11-26T15:00:00Z";
            const restDays: WeekdayType[] = trial % 2 === 0 ? [] : [6, 7];
            const actual = getDateStreak({
                dates,
                date,
                timeZone: "UTC",
                restDays,
            });
            const expected = bruteStreak({
                dates,
                date,
                timeZone: "UTC",
                restDays,
            });

            expect(serialize(actual)).toEqual(serialize(expected));
        }
    });
});

function serialize(
    streak:
        | {
              current: { length: number; start: Date; end: Date } | undefined;
              longest: { length: number; start: Date; end: Date } | undefined;
          }
        | undefined,
) {
    if (streak === undefined) return undefined;
    return {
        current: serializeRun(streak.current),
        longest: serializeRun(streak.longest),
    };
}

function serializeRun(
    run: { length: number; start: Date; end: Date } | undefined,
) {
    if (run === undefined) return undefined;
    return {
        length: run.length,
        start: run.start.toISOString(),
        end: run.end.toISOString(),
    };
}

/** Slow streak that walks every calendar day. */
function bruteStreak({
    dates,
    date,
    timeZone,
    restDays,
}: {
    dates: readonly string[];
    date: string;
    timeZone: string;
    restDays: readonly WeekdayType[];
}) {
    const clock = createDayClock({ timeZone });
    const skipped = new Set(skippedDaysOf(timeZone));
    const rest = new Set(restDays);
    const limit = Date.parse(date);
    const today = clock.dayOf({ epochMilliseconds: limit });
    const active = new Set<number>();
    for (const value of dates) {
        const instant = Date.parse(value);
        if (instant > limit) continue;
        const day = clock.dayOf({ epochMilliseconds: instant });
        if (skipped.has(day) || rest.has(weekdayOfDay(day))) continue;
        active.add(day);
    }

    const days = [...active].sort((left, right) => left - right);
    const runs: { start: number; end: number; length: number }[] = [];
    for (const day of days) {
        const last = runs[runs.length - 1];
        if (
            last !== undefined &&
            previousRequired(day, rest, skipped) === last.end
        ) {
            last.end = day;
            last.length += 1;
        } else {
            runs.push({ start: day, end: day, length: 1 });
        }
    }

    const longest = runs.reduce<
        { start: number; end: number; length: number } | undefined
    >((best, run) => {
        if (best === undefined || run.length > best.length) return run;
        return best;
    }, undefined);

    const last = runs[runs.length - 1];
    const previous = previousRequired(today, rest, skipped);
    const current =
        last !== undefined && (last.end === today || last.end === previous)
            ? last
            : undefined;

    return {
        current: toRun(current, clock),
        longest: toRun(longest, clock),
    };
}

function previousRequired(
    day: number,
    rest: ReadonlySet<WeekdayType>,
    skipped: ReadonlySet<number>,
): number | undefined {
    if (rest.size === 7) return undefined;
    let candidate = day - 1;
    for (let step = 0; step < 16; step += 1) {
        if (!skipped.has(candidate) && !rest.has(weekdayOfDay(candidate))) {
            return candidate;
        }
        candidate -= 1;
    }
    return undefined;
}

function toRun(
    run: { start: number; end: number; length: number } | undefined,
    clock: ReturnType<typeof createDayClock>,
) {
    if (run === undefined) return undefined;
    return {
        length: run.length,
        start: new Date(clock.startOf({ day: run.start })),
        end: new Date(clock.startOf({ day: run.end })),
    };
}
