import { describe, expect, it } from "vitest";
import { convertToTimeZone } from "./convert-to-time-zone.js";

describe("convertToTimeZone", () => {
    it("matches every documented example", () => {
        const fromNewYork = convertToTimeZone({
            date: { year: 2026, month: 12, day: 20, hour: 10 },
            timeZone: "Asia/Kolkata",
            fromTimeZone: "America/New_York",
        });
        expect(fromNewYork?.hour).toBe(20);
        expect(fromNewYork?.minute).toBe(30);
        expect(fromNewYork?.day).toBe(20);
        expect(fromNewYork?.offsetMinutes).toBe(330);

        const fromUtc = convertToTimeZone({
            date: "2026-12-20T10:00:00Z",
            timeZone: "Asia/Kolkata",
        });
        expect(fromUtc?.hour).toBe(15);
        expect(fromUtc?.minute).toBe(30);
        expect(fromUtc?.offsetMinutes).toBe(330);
    });

    it("shows an instant in the target zone and ignores fromTimeZone", () => {
        const instant = new Date("2026-12-20T10:00:00Z");
        expect(
            convertToTimeZone({
                date: instant,
                timeZone: "Asia/Kolkata",
                fromTimeZone: "America/New_York",
            }),
        ).toEqual(
            convertToTimeZone({
                date: instant.getTime(),
                timeZone: "Asia/Kolkata",
            }),
        );
        expect(
            convertToTimeZone({
                date: "2026-12-20T10:00:00Z",
                timeZone: "America/New_York",
            })?.hour,
        ).toBe(5);
    });

    it("reads a date-only string as midnight in fromTimeZone", () => {
        const parts = convertToTimeZone({
            date: "2026-12-20",
            timeZone: "Asia/Kolkata",
            fromTimeZone: "America/New_York",
        });
        expect(parts?.year).toBe(2026);
        expect(parts?.month).toBe(12);
        expect(parts?.day).toBe(20);
        expect(parts?.hour).toBe(10);
        expect(parts?.minute).toBe(30);
    });

    it("uses the system zone when fromTimeZone is omitted", () => {
        const systemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        expect(
            convertToTimeZone({
                date: { year: 2026, month: 12, day: 20, hour: 10 },
                timeZone: "UTC",
            }),
        ).toEqual(
            convertToTimeZone({
                date: { year: 2026, month: 12, day: 20, hour: 10 },
                timeZone: "UTC",
                fromTimeZone: systemZone,
            }),
        );
        expect(
            convertToTimeZone({
                date: "2026-12-20",
                timeZone: "UTC",
            }),
        ).toEqual(
            convertToTimeZone({
                date: "2026-12-20",
                timeZone: "UTC",
                fromTimeZone: systemZone,
            }),
        );
    });

    it("follows disambiguation for a skipped or repeated source time", () => {
        const gap = {
            year: 2024,
            month: 3,
            day: 10,
            hour: 2,
            minute: 30,
        };
        const overlap = {
            year: 2024,
            month: 11,
            day: 3,
            hour: 1,
            minute: 30,
        };

        expect(
            convertToTimeZone({
                date: gap,
                timeZone: "UTC",
                fromTimeZone: "America/New_York",
            })?.hour,
        ).toBe(7);
        expect(
            convertToTimeZone({
                date: gap,
                timeZone: "UTC",
                fromTimeZone: "America/New_York",
                disambiguation: "earlier",
            })?.hour,
        ).toBe(6);
        expect(
            convertToTimeZone({
                date: gap,
                timeZone: "UTC",
                fromTimeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
        expect(
            convertToTimeZone({
                date: overlap,
                timeZone: "UTC",
                fromTimeZone: "America/New_York",
                disambiguation: "later",
            })?.hour,
        ).toBe(6);
        expect(
            convertToTimeZone({
                date: overlap,
                timeZone: "UTC",
                fromTimeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for a skipped date-only day or unusable values", () => {
        expect(
            convertToTimeZone({
                date: "2011-12-30",
                timeZone: "UTC",
                fromTimeZone: "Pacific/Apia",
            }),
        ).toBeUndefined();
        expect(
            convertToTimeZone({
                date: "2024-02-30",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            convertToTimeZone({
                date: new Date(Number.NaN),
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            convertToTimeZone({
                date: { year: 2024, month: 2, day: 30 },
                timeZone: "UTC",
                fromTimeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            convertToTimeZone({
                date: { year: 2024, month: 13 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            convertToTimeZone({
                date: "2026-12-20T10:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            convertToTimeZone({
                date: "2026-12-20T10:00:00Z",
                timeZone: "UTC",
                fromTimeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            convertToTimeZone({
                date: { year: 2026, month: 12, day: 20, hour: 10 },
                timeZone: "UTC",
                fromTimeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            convertToTimeZone({
                date: { year: 2026.5 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen Date or arguments object", () => {
        const date = Object.freeze(new Date("2026-12-20T10:00:00Z"));
        const time = date.getTime();
        const fields = Object.freeze({
            year: 2026,
            month: 12,
            day: 20,
            hour: 10,
        });
        const input = Object.freeze({
            date,
            timeZone: "Asia/Kolkata",
            fromTimeZone: "America/New_York",
        });
        const fieldsInput = Object.freeze({
            date: fields,
            timeZone: "Asia/Kolkata",
            fromTimeZone: "America/New_York",
        });

        expect(convertToTimeZone(input)?.hour).toBe(15);
        expect(convertToTimeZone(fieldsInput)?.hour).toBe(20);
        expect(date.getTime()).toBe(time);
        expect(fields).toEqual({
            year: 2026,
            month: 12,
            day: 20,
            hour: 10,
        });
    });
});
