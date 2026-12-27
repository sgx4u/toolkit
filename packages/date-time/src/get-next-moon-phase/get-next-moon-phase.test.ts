import { describe, expect, it } from "vitest";
import { getNextMoonPhase } from "./get-next-moon-phase.js";
import { getMoonPhase } from "../get-moon-phase/get-moon-phase.js";
import type { PrincipalMoonPhaseType } from "../types/astronomy.type.js";

const day = 86_400_000;

/** Published instants, in UTC. */
const published: readonly (readonly [string, PrincipalMoonPhaseType])[] = [
    ["1900-01-01T13:52Z", "new-moon"],
    ["1900-01-15T19:07Z", "full-moon"],
    ["1977-02-18T03:37Z", "new-moon"],
    ["2000-01-06T18:14Z", "new-moon"],
    ["2000-01-21T04:40Z", "full-moon"],
    ["2023-08-31T01:35Z", "full-moon"],
    ["2024-01-04T03:30Z", "last-quarter"],
    ["2024-01-18T03:53Z", "first-quarter"],
    ["2024-04-08T18:21Z", "new-moon"],
    ["2025-09-07T18:09Z", "full-moon"],
    ["2026-08-12T17:37Z", "new-moon"],
    ["2044-01-21T23:47Z", "last-quarter"],
    ["2099-09-14T16:52Z", "new-moon"],
    ["2099-09-29T10:47Z", "full-moon"],
];

describe("getNextMoonPhase", () => {
    it.each(published)("finds the published %s %s", (instant, phase) => {
        const expected = Date.parse(instant);

        for (const daysBefore of [0.1, 3, 15, 29]) {
            const next = getNextMoonPhase({
                date: expected - daysBefore * day,
                phase,
            });

            expect(next?.name).toBe(phase);
            expect(
                Math.abs((next?.date.getTime() ?? 0) - expected),
            ).toBeLessThan(10 * 60_000);
        }
    });

    it("gives the instant of its example", () => {
        expect(
            getNextMoonPhase({
                date: "2026-08-01T00:00:00Z",
                phase: "new-moon",
            })?.date.toISOString(),
        ).toMatch(/^2026-08-12T17:37/);
    });

    it("finds whichever phase comes first", () => {
        expect(getNextMoonPhase({ date: "2024-04-07T00:00:00Z" })?.name).toBe(
            "new-moon",
        );
        expect(getNextMoonPhase({ date: "2024-04-09T00:00:00Z" })?.name).toBe(
            "first-quarter",
        );
    });

    it("lists the phases in turn when each result is passed back", () => {
        const order = [
            "new-moon",
            "first-quarter",
            "full-moon",
            "last-quarter",
        ];
        let previous = getNextMoonPhase({ date: "2024-04-08T00:00:00Z" });
        for (let step = 1; step <= 400; step += 1) {
            const next = getNextMoonPhase({ date: previous!.date });
            const gap = (Number(next?.date) - Number(previous?.date)) / day;

            expect(next?.name).toBe(order[step % 4]);
            expect(gap).toBeGreaterThan(6);
            expect(gap).toBeLessThan(9);
            previous = next;
        }
    });

    it("steps by one cycle for one phase", () => {
        const first = getNextMoonPhase({
            date: "2026-01-01T00:00:00Z",
            phase: "full-moon",
        });
        const second = getNextMoonPhase({
            date: first!.date,
            phase: "full-moon",
        });
        const gap = (Number(second?.date) - Number(first?.date)) / day;

        expect(gap).toBeGreaterThan(29);
        expect(gap).toBeLessThan(30);
    });

    it("agrees with getMoonPhase", () => {
        const next = getNextMoonPhase({
            date: "2026-01-01T00:00:00Z",
            phase: "first-quarter",
        });

        expect(getMoonPhase(next!.date)?.fraction).toBeCloseTo(0.25, 6);
    });

    it("skips a phase less than a second ahead", () => {
        const search = (date: number | string): number =>
            Number(getNextMoonPhase({ date, phase: "full-moon" })?.date);
        const full = search("2026-01-01T00:00:00Z");

        expect(Math.abs(search(full - 1500) - full)).toBeLessThan(100);
        expect(search(full - 500)).toBeGreaterThan(full + 29 * day);
    });

    it("finds the last phase inside the range of Date", () => {
        const next = getNextMoonPhase({ date: 8.64e15 - 10 * day });

        expect(next?.name).toBe("first-quarter");
        expect(Number(next?.date)).toBeLessThanOrEqual(8.64e15);
    });

    it("returns undefined for a date it cannot use", () => {
        expect(getNextMoonPhase({ date: "nope" })).toBeUndefined();
        expect(getNextMoonPhase({ date: 8.64e15 })).toBeUndefined();
    });

    it("takes the date itself", () => {
        for (const date of [
            "2026-08-13T00:00:00Z",
            new Date("2026-08-13T00:00:00Z"),
        ]) {
            expect(getNextMoonPhase(date)).toEqual(getNextMoonPhase({ date }));
            expect(getNextMoonPhase(date)?.name).toBe("first-quarter");
        }
    });
});
