import { describe, expect, it } from "vitest";
import { getWeekdayNames } from "./get-weekday-names.js";

describe("getWeekdayNames", () => {
    it("starts the English long names on Monday", () => {
        expect(getWeekdayNames({ locale: "en-US" })?.[0]).toBe("Monday");
        expect(getWeekdayNames({ locale: "en-US", width: "short" })?.[0]).toBe(
            "Mon",
        );
        expect(getWeekdayNames({ locale: "en-US", weekStartsOn: 7 })?.[0]).toBe(
            "Sunday",
        );
        expect(getWeekdayNames({ locale: "en-US" })).toHaveLength(7);
    });

    it("rotates to Sunday and shortens the names", () => {
        expect(getWeekdayNames({ locale: "en-US", weekStartsOn: 7 })).toEqual([
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
        ]);
        expect(getWeekdayNames()).toEqual(
            getWeekdayNames({ width: "long", weekStartsOn: 1 }),
        );
    });

    it("returns undefined for a locale the runtime rejects", () => {
        expect(getWeekdayNames({ locale: "not a tag" })).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({ locale: "en-US" });
        expect(getWeekdayNames(input)?.[0]).toBe("Monday");
        expect(input).toEqual({ locale: "en-US" });
    });
});
