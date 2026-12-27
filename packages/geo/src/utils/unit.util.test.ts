import { describe, expect, it } from "vitest";
import { fromMeters, toMeters } from "./unit.util.js";

describe("toMeters and fromMeters", () => {
    it.each([
        ["meter", 1],
        ["kilometer", 1000],
        ["mile", 1609.344],
        ["nautical-mile", 1852],
        ["foot", 0.3048],
        ["yard", 0.9144],
    ] as const)("knows the length of one of %s", (unit, meters) => {
        expect(toMeters(1, unit)).toBe(meters);
        expect(fromMeters(meters, unit)).toBe(1);
    });
});
