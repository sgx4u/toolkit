import { describe, expect, it } from "vitest";
import { formatDurationAsClock } from "../index.js";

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
        expect(formatDurationAsClock({ duration: { days: 1 } })).toBe(
            "24:00:00",
        );
        expect(formatDurationAsClock({ duration: { weeks: 1 } })).toBe(
            "168:00:00",
        );
    });

    it("rejects a string and a non-finite number", () => {
        expect(
            formatDurationAsClock({ duration: "1" as never }),
        ).toBeUndefined();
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
