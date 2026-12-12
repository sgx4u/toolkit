import { describe, expect, it } from "vitest";
import { getEarliestDate } from "../index.js";

describe("getEarliestDate", () => {
    it("returns undefined for an empty list and does not reorder the input", () => {
        const dates = ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"];
        expect(getEarliestDate({ dates: [] })).toBeUndefined();
        expect(getEarliestDate({ dates })?.toISOString()).toBe(
            "2024-01-01T00:00:00.000Z",
        );
        expect(dates[0]).toBe("2024-01-02T00:00:00Z");
    });

    it("returns the only date, and that instant when two dates are equal", () => {
        expect(
            getEarliestDate({ dates: ["2024-01-02T00:00:00Z"] })?.toISOString(),
        ).toBe("2024-01-02T00:00:00.000Z");
        expect(
            getEarliestDate({
                dates: ["2024-01-02T00:00:00Z", "2024-01-02T00:00:00Z"],
            })?.toISOString(),
        ).toBe("2024-01-02T00:00:00.000Z");
    });
    it("throws a TypeError when dates is not an array", () => {
        expect(() => getEarliestDate({ dates: null as never })).toThrow(
            TypeError,
        );
    });

    it("returns undefined when an entry is not a real date", () => {
        expect(getEarliestDate({ dates: ["nope"] })).toBeUndefined();
    });
});
