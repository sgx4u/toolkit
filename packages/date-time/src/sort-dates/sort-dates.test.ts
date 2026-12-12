import { describe, expect, it } from "vitest";
import { sortDates } from "../index.js";

describe("sortDates", () => {
    it("returns a new array and leaves the input in place", () => {
        const dates = ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"];
        expect(sortDates({ dates })?.map((date) => date.toISOString())).toEqual(
            ["2024-01-01T00:00:00.000Z", "2024-01-02T00:00:00.000Z"],
        );
        expect(dates[0]).toBe("2024-01-02T00:00:00Z");
        expect(
            sortDates({ dates, order: "descending" })?.[0]?.toISOString(),
        ).toBe("2024-01-02T00:00:00.000Z");
        expect(sortDates({ dates: "not-array" as unknown as string[] })).toBe(
            undefined,
        );
    });
});

describe("sortDates invalid input and ties", () => {
    it("returns undefined when dates is not an array", () => {
        expect(sortDates({ dates: "nope" as never })).toBeUndefined();
    });

    it("throws a RangeError for an unknown order", () => {
        expect(() =>
            sortDates({ dates: [], order: "sideways" as never }),
        ).toThrow(RangeError);
    });

    it("returns undefined when an entry is not a date", () => {
        expect(
            sortDates({ dates: ["2026-01-01T00:00:00Z", "nope"] }),
        ).toBeUndefined();
    });

    it("keeps equal dates in their original order for both directions", () => {
        const dates = [new Date(5), new Date(1), new Date(5)];
        expect(sortDates({ dates })?.map((date) => date.getTime())).toEqual([
            1, 5, 5,
        ]);
        expect(
            sortDates({ dates, order: "descending" })?.map((date) =>
                date.getTime(),
            ),
        ).toEqual([5, 5, 1]);
    });
});

describe("sortDates date-only strings", () => {
    it("reads a date-only string in the given zone", () => {
        const dates = ["2026-01-01", "2026-01-01T01:00:00Z"];
        const first = (timeZone: string) =>
            sortDates({ dates, timeZone })?.[0]?.toISOString();
        expect(first("UTC")).toBe("2026-01-01T00:00:00.000Z");
        expect(first("America/New_York")).toBe("2026-01-01T01:00:00.000Z");
    });
});
