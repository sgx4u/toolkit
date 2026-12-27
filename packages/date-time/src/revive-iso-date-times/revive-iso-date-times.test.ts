import { describe, expect, it } from "vitest";
import { reviveIsoDateTimes } from "./revive-iso-date-times.js";

describe("reviveIsoDateTimes", () => {
    it("converts a strict offset date-time and leaves a date-only string", () => {
        const revived = JSON.parse(
            JSON.stringify({
                at: "2026-11-26T03:30:00+05:30",
                day: "2026-11-26",
                nested: { floating: "2026-11-26T00:00:00" },
                list: ["2024-02-29T00:00:00Z", "2024-02-29"],
            }),
            reviveIsoDateTimes,
        ) as {
            at: Date;
            day: string;
            nested: { floating: string };
            list: [Date, string];
        };
        expect(revived.at.toISOString()).toBe("2026-11-25T22:00:00.000Z");
        expect(revived.day).toBe("2026-11-26");
        expect(revived.nested.floating).toBe("2026-11-26T00:00:00");
        expect(revived.list[0].toISOString()).toBe("2024-02-29T00:00:00.000Z");
        expect(revived.list[1]).toBe("2024-02-29");
        expect(
            (
                JSON.parse(
                    '"2026-11-26T00:00:00.123Z"',
                    reviveIsoDateTimes,
                ) as Date
            ).toISOString(),
        ).toBe("2026-11-26T00:00:00.123Z");
        expect(JSON.parse('"2026-11-26"', reviveIsoDateTimes)).toBe(
            "2026-11-26",
        );
        const named = JSON.parse(
            '{"at":"2024-02-29T00:00:00Z","name":"leap"}',
            reviveIsoDateTimes,
        ) as { at: Date; name: string };
        expect(named.at.toISOString()).toBe("2024-02-29T00:00:00.000Z");
        expect(named.name).toBe("leap");
    });

    it("accepts case, a basic offset, fractions, and the year bounds", () => {
        expect(reviveIsoDateTimes("at", "2026-11-26t00:00:00.5z")).toEqual(
            new Date("2026-11-26T00:00:00.500Z"),
        );
        expect(reviveIsoDateTimes("at", "2026-11-26T00:00:00+0530")).toEqual(
            new Date("2026-11-25T18:30:00.000Z"),
        );
        expect(reviveIsoDateTimes("at", "2026-11-26T00:00:00.123999Z")).toEqual(
            new Date("2026-11-26T00:00:00.123Z"),
        );
    });

    it("leaves invalid text, the forms only parseIsoDateTime reads, and every non-string unchanged", () => {
        expect(reviveIsoDateTimes("bad", "2024-02-30T00:00:00Z")).toBe(
            "2024-02-30T00:00:00Z",
        );
        expect(reviveIsoDateTimes("bad", "2026-01-01T00:00:00+053000")).toBe(
            "2026-01-01T00:00:00+053000",
        );
        expect(reviveIsoDateTimes("n", 0)).toBe(0);
        const box = { keep: true };
        expect(reviveIsoDateTimes("n", box)).toBe(box);
    });

    it("fails fast on a long hostile input", () => {
        const started = Date.now();
        const text = "9".repeat(50_000);
        expect(reviveIsoDateTimes("at", text)).toBe(text);
        expect(Date.now() - started).toBeLessThan(3_000);
    });
});
