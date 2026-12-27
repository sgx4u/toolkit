import { describe, expect, it } from "vitest";
import { getObservedDate } from "./get-observed-date.js";

const independenceDay = { year: 2026, month: 7, day: 4 };

describe("getObservedDate", () => {
    it("moves Saturday 4 July 2026 to Friday", () => {
        expect(
            getObservedDate({
                date: independenceDay,
                policy: "nearest-weekday",
            }),
        ).toEqual({
            year: 2026,
            month: 7,
            day: 3,
        });
        expect(
            getObservedDate({
                date: { year: 2020, month: 7, day: 4 },
                policy: "nearest-weekday",
            }),
        ).toEqual({ year: 2020, month: 7, day: 3 });
        expect(
            getObservedDate({
                date: { year: 2020, month: 7, day: 4 },
                policy: "next-monday",
            }),
        ).toEqual({ year: 2020, month: 7, day: 6 });
        expect(
            getObservedDate({
                date: { year: 2020, month: 7, day: 4 },
                policy: "none",
            }),
        ).toEqual({ year: 2020, month: 7, day: 4 });
        expect(
            getObservedDate({
                date: { year: 2020, month: 7, day: 4 },
                policy: "next-weekday",
            }),
        ).toEqual({ year: 2020, month: 7, day: 6 });
        expect(
            getObservedDate({
                date: { year: 2022, month: 12, day: 25 },
                policy: "sunday-to-monday",
            }),
        ).toEqual({ year: 2022, month: 12, day: 26 });
        expect(
            getObservedDate({
                date: { year: 2021, month: 12, day: 25 },
                policy: "sunday-to-monday",
            }),
        ).toEqual({ year: 2021, month: 12, day: 25 });
    });

    it("leaves a weekday in place and moves a weekend by the chosen policy", () => {
        expect(
            getObservedDate({
                date: { year: 2026, month: 7, day: 3 },
                policy: "nearest-weekday",
            }),
        ).toEqual({ year: 2026, month: 7, day: 3 });
        expect(
            getObservedDate({ date: independenceDay, policy: "none" }),
        ).toEqual(independenceDay);
        expect(
            getObservedDate({
                date: independenceDay,
                policy: "next-weekday",
            }),
        ).toEqual({
            year: 2026,
            month: 7,
            day: 6,
        });
        expect(
            getObservedDate({
                date: independenceDay,
                policy: "next-monday",
            }),
        ).toEqual({
            year: 2026,
            month: 7,
            day: 6,
        });
        expect(
            getObservedDate({
                date: { year: 2026, month: 7, day: 5 },
                policy: "nearest-weekday",
            }),
        ).toEqual({ year: 2026, month: 7, day: 6 });
        expect(
            getObservedDate({
                date: { year: 2022, month: 1, day: 1 },
                policy: "nearest-weekday",
            }),
        ).toEqual({ year: 2021, month: 12, day: 31 });
    });

    it("returns undefined for a date that is not a calendar date", () => {
        expect(
            getObservedDate({
                date: { year: 2026, month: 7, day: 4.5 },
                policy: "none",
            }),
        ).toBeUndefined();
        expect(
            getObservedDate({
                date: { year: 2020, month: 13, day: 1 },
                policy: "next-weekday",
            }),
        ).toBeUndefined();
        expect(
            getObservedDate({
                date: { year: 2020, month: 2, day: 30 },
                policy: "next-weekday",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when next-weekday has no open weekday", () => {
        expect(
            getObservedDate({
                date: independenceDay,
                policy: "next-weekday",
                workingDays: [],
            }),
        ).toBeUndefined();
        expect(
            getObservedDate({
                date: independenceDay,
                policy: "nearest-weekday",
                workingDays: [],
            }),
        ).toEqual({ year: 2026, month: 7, day: 3 });
    });

    it("treats non-working days as the weekend", () => {
        expect(
            getObservedDate({
                date: independenceDay,
                policy: "nearest-weekday",
            }),
        ).toEqual(
            getObservedDate({
                date: independenceDay,
                policy: "nearest-weekday",
                workingDays: [1, 2, 3, 4, 5],
            }),
        );
        expect(
            getObservedDate({
                date: { year: 2026, month: 7, day: 3 },
                policy: "nearest-weekday",
                workingDays: [1, 2, 3, 4, 7],
            }),
        ).toEqual({ year: 2026, month: 7, day: 2 });
        expect(
            getObservedDate({
                date: { year: 2024, month: 6, day: 2 },
                policy: "nearest-weekday",
                workingDays: [2, 3, 4, 5, 6],
            }),
        ).toEqual({ year: 2024, month: 6, day: 1 });
    });

    it.each([
        { scenario: "Sunday", day: 29 },
        { scenario: "Saturday", day: 28 },
    ])("moves a $scenario holiday to Monday", ({ day }) => {
        expect(
            getObservedDate({
                date: { year: 2026, month: 11, day },
                policy: "next-monday",
            }),
        ).toEqual({ year: 2026, month: 11, day: 30 });
    });

    it.each([
        "next-weekday",
        "nearest-weekday",
        "next-monday",
        "sunday-to-monday",
        "none",
    ] as const)(
        "returns undefined for %s when day arithmetic cannot move",
        (policy) => {
            expect(
                getObservedDate({
                    date: { year: 1e15, month: 1, day: 1 },
                    policy,
                }),
            ).toBeUndefined();
            expect(
                getObservedDate({
                    date: { year: 275_761, month: 1, day: 1 },
                    policy,
                }),
            ).toBeUndefined();
        },
    );

    it("still observes the last year of the range", () => {
        expect(
            getObservedDate({
                date: { year: 275_760, month: 1, day: 1 },
                policy: "next-weekday",
            }),
        ).toBeDefined();
    });

    it("returns a new object, also when the date does not move", () => {
        const date = { year: 2026, month: 1, day: 5 };
        for (const policy of ["none", "next-weekday"] as const) {
            const observed = getObservedDate({ date, policy });
            expect(observed).toEqual(date);
            expect(observed).not.toBe(date);
        }
    });
});
