import { describe, expect, it, vi } from "vitest";
import { formatDuration } from "../format-duration/format-duration.js";
import { millisecondsToDuration } from "../milliseconds-to-duration/milliseconds-to-duration.js";
import { getEstimatedCompletion } from "./get-estimated-completion.js";

describe("getEstimatedCompletion", () => {
    it("matches the documented examples", () => {
        expect(
            getEstimatedCompletion({
                startedAt: "2026-01-01T00:00:00Z",
                completed: 25,
                total: 100,
                now: "2026-01-01T00:00:50Z",
                timeZone: "UTC",
            })?.remainingMilliseconds,
        ).toBe(150_000);
        const estimate = getEstimatedCompletion({
            startedAt: "2026-01-01T00:00:00Z",
            completed: 25,
            total: 100,
            now: "2026-01-01T00:00:50Z",
            timeZone: "UTC",
        });
        const remaining =
            estimate === undefined
                ? undefined
                : millisecondsToDuration(estimate.remainingMilliseconds);
        expect(
            remaining === undefined
                ? undefined
                : formatDuration({ duration: remaining, locale: "en" }),
        ).toBe("2 minutes, 30 seconds");
        expect(estimate?.unitsPerSecond).toBe(0.5);
        expect(estimate?.completesAt.toISOString()).toBe(
            "2026-01-01T00:03:20.000Z",
        );
    });

    it("returns zero remaining time when the job is done", () => {
        expect(
            getEstimatedCompletion({
                startedAt: "2026-01-01T00:00:00Z",
                completed: 100,
                total: 100,
                now: "2026-01-01T00:00:50Z",
                timeZone: "UTC",
            }),
        ).toEqual({
            remainingMilliseconds: 0,
            completesAt: new Date("2026-01-01T00:00:50Z"),
            unitsPerSecond: 2,
        });
        expect(
            getEstimatedCompletion({
                startedAt: "2026-01-01T00:00:00Z",
                completed: 120,
                total: 100,
                now: "2026-01-01T00:00:50Z",
                timeZone: "UTC",
            })?.remainingMilliseconds,
        ).toBe(0);
    });

    it("counts from the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-01T00:00:50Z"));
        try {
            expect(
                getEstimatedCompletion({
                    startedAt: "2026-01-01T00:00:00Z",
                    completed: 25,
                    total: 100,
                    timeZone: "UTC",
                })?.remainingMilliseconds,
            ).toBe(150_000);
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns undefined for unusable progress, time, or dates", () => {
        const base = {
            startedAt: "2026-01-01T00:00:00Z",
            completed: 25,
            total: 100,
            now: "2026-01-01T00:00:50Z",
            timeZone: "UTC",
        };
        expect(
            getEstimatedCompletion({ ...base, completed: 0 }),
        ).toBeUndefined();
        expect(
            getEstimatedCompletion({ ...base, completed: -1 }),
        ).toBeUndefined();
        expect(getEstimatedCompletion({ ...base, total: 0 })).toBeUndefined();
        expect(getEstimatedCompletion({ ...base, total: -4 })).toBeUndefined();
        expect(
            getEstimatedCompletion({
                ...base,
                now: "2026-01-01T00:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getEstimatedCompletion({
                ...base,
                startedAt: "2026-01-01T00:01:00Z",
            }),
        ).toBeUndefined();
        expect(
            getEstimatedCompletion({ ...base, completed: Number.NaN }),
        ).toBeUndefined();
        expect(
            getEstimatedCompletion({
                ...base,
                total: Number.POSITIVE_INFINITY,
            }),
        ).toBeUndefined();
        expect(
            getEstimatedCompletion({ ...base, startedAt: "2024-02-30" }),
        ).toBeUndefined();
        expect(
            getEstimatedCompletion({ ...base, now: "nope" }),
        ).toBeUndefined();
        expect(
            getEstimatedCompletion({ ...base, timeZone: "Mars/Base" }),
        ).toBeUndefined();
        expect(
            getEstimatedCompletion({
                ...base,
                completed: 100,
                now: "2026-01-01T00:00:00Z",
            }),
        ).toBeUndefined();
    });

    it("does not mutate frozen input", () => {
        const input = Object.freeze({
            startedAt: "2026-01-01T00:00:00Z",
            completed: 25,
            total: 100,
            now: "2026-01-01T00:00:50Z",
            timeZone: "UTC",
        });

        expect(getEstimatedCompletion(input)?.unitsPerSecond).toBe(0.5);
        expect(input.completed).toBe(25);
    });

    it("matches the steady-rate formula on random progress", () => {
        let seed = 20260101;
        const next = () => {
            seed = (seed * 1_664_525 + 1_013_904_223) >>> 0;
            return seed;
        };

        for (let trial = 0; trial < 40; trial += 1) {
            const completed = 1 + (next() % 80);
            const total = completed + 1 + (next() % 40);
            const elapsedSeconds = 1 + (next() % 120);
            const actual = getEstimatedCompletion({
                startedAt: "2026-01-01T00:00:00Z",
                completed,
                total,
                now: new Date(
                    Date.parse("2026-01-01T00:00:00Z") + elapsedSeconds * 1_000,
                ),
                timeZone: "UTC",
            });
            const unitsPerSecond = completed / elapsedSeconds;
            const remainingMilliseconds =
                ((total - completed) / unitsPerSecond) * 1_000;

            expect(actual?.unitsPerSecond).toBeCloseTo(unitsPerSecond);
            expect(actual?.remainingMilliseconds).toBeCloseTo(
                remainingMilliseconds,
            );
            expect(actual?.completesAt.getTime()).toBe(
                new Date(
                    Date.parse("2026-01-01T00:00:00Z") +
                        elapsedSeconds * 1_000 +
                        (actual?.remainingMilliseconds ?? 0),
                ).getTime(),
            );
        }
    });
});
