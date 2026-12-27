import { describe, expect, it } from "vitest";
import { getMeasurementSystem } from "./get-measurement-system.js";

describe("getMeasurementSystem", () => {
    it.each([
        ["US", "mile", "fahrenheit", "letter"],
        ["GB", "mile", "celsius", "a4"],
        ["LR", "mile", "celsius", "a4"],
        ["CA", "kilometer", "celsius", "letter"],
        ["BS", "kilometer", "fahrenheit", "a4"],
        ["DEU", "kilometer", "celsius", "a4"],
    ])("reads %s", (country, distance, temperature, paperSize) => {
        expect(getMeasurementSystem(country)).toEqual({
            distance,
            temperature,
            paperSize,
        });
    });

    it("returns undefined for an unknown country", () => {
        expect(getMeasurementSystem("ZZ")).toBeUndefined();
    });

    it.each(["AS", "GU", "MP", "PR", "UM", "VI"])(
        "gives the United States territory %s the units of the United States",
        (territory) => {
            expect(getMeasurementSystem(territory)).toEqual(
                getMeasurementSystem("US"),
            );
        },
    );
});
