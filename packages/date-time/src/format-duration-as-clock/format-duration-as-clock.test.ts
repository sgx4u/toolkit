import { describe, expect, it } from "vitest";
import { formatDurationAsClock } from "./format-duration-as-clock.js";

describe("formatDurationAsClock", () => {
    it("pads hours, minutes, and seconds", () => {
        expect(
            formatDurationAsClock({
                duration: { hours: 1, minutes: 2, seconds: 3 },
            }),
        ).toBe("01:02:03");
        expect(
            formatDurationAsClock({
                duration: { hours: 1, minutes: 2, seconds: 3 },
                alwaysShowHours: true,
                showMilliseconds: false,
            }),
        ).toBe("01:02:03");
        expect(formatDurationAsClock({ duration: 0 })).toBe("00:00:00");
        expect(formatDurationAsClock(0)).toBe("00:00:00");
        expect(
            formatDurationAsClock({
                duration: { hours: 100, minutes: 1, seconds: 2 },
            }),
        ).toBe("100:01:02");
    });

    it("hides a zero hour, shows milliseconds, and keeps a leading minus", () => {
        expect(
            formatDurationAsClock({
                duration: { minutes: 1, seconds: 2, milliseconds: 3 },
                alwaysShowHours: false,
                showMilliseconds: true,
            }),
        ).toBe("01:02.003");
        expect(formatDurationAsClock({ duration: -3_661_000 })).toBe(
            "-01:01:01",
        );
        expect(formatDurationAsClock(-3_661_000)).toBe("-01:01:01");
        expect(formatDurationAsClock({ duration: { days: 1 } })).toBe(
            "24:00:00",
        );
        expect(formatDurationAsClock({ duration: { weeks: 1 } })).toBe(
            "168:00:00",
        );
    });

    it("returns undefined for a non-finite number", () => {
        expect(formatDurationAsClock({ duration: Number.NaN })).toBeUndefined();
        expect(
            formatDurationAsClock({ duration: Number.POSITIVE_INFINITY }),
        ).toBeUndefined();
    });
});

describe("formatDurationAsClock years and months", () => {
    it("returns undefined instead of dropping them", () => {
        expect(
            formatDurationAsClock({ duration: { years: 1, hours: 2 } }),
        ).toBeUndefined();
        expect(
            formatDurationAsClock({ duration: { months: 1 } }),
        ).toBeUndefined();
        expect(formatDurationAsClock({ duration: { days: 1, hours: 2 } })).toBe(
            "26:00:00",
        );
    });
});

describe("formatDurationAsClock fractions and lengths past exact integers", () => {
    it("keeps a millisecond that binary fractions store just below", () => {
        expect(
            formatDurationAsClock({
                duration: { seconds: 1.001 },
                showMilliseconds: true,
            }),
        ).toBe("00:00:01.001");
        expect(
            formatDurationAsClock({
                duration: { hours: 269.71 },
                showMilliseconds: true,
            }),
        ).toBe("269:42:36.000");
    });

    it("rounds a part of a millisecond and has no negative zero", () => {
        expect(formatDurationAsClock({ duration: 59_999.6 })).toBe("00:01:00");
        expect(formatDurationAsClock({ duration: -0.4 })).toBe("00:00:00");
        expect(formatDurationAsClock(-400)).toBe("00:00:00");
        expect(formatDurationAsClock(-1_000)).toBe("-00:00:01");
        expect(
            formatDurationAsClock({ duration: -1.5, showMilliseconds: true }),
        ).toBe("-00:00:00.002");
    });

    it.each([{ days: 1e308 }, { hours: 1e21 }, 2 ** 53])(
        "returns undefined for %o",
        (duration) => {
            expect(formatDurationAsClock({ duration })).toBeUndefined();
        },
    );
});

describe("formatDurationAsClock boolean options", () => {
    it("does not change a frozen duration", () => {
        const duration = Object.freeze({ hours: 1, minutes: 2, seconds: 3 });

        expect(formatDurationAsClock(duration)).toBe("01:02:03");
        expect(duration).toEqual({ hours: 1, minutes: 2, seconds: 3 });
    });
});
