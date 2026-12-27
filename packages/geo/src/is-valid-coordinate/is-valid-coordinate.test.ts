import { describe, expect, it } from "vitest";
import { isValidCoordinate } from "./is-valid-coordinate.js";

describe("isValidCoordinate", () => {
    it.each([
        { latitude: 0, longitude: 0 },
        { latitude: 90, longitude: 180 },
        { latitude: -90, longitude: -180, accuracy: 5 },
    ])("accepts %o", (value) => {
        expect(isValidCoordinate(value)).toBe(true);
    });

    it.each([
        undefined,
        null,
        "48,2",
        [48, 2],
        { lat: 48, lng: 2 },
        { latitude: "48", longitude: "2" },
        { latitude: 90.1, longitude: 0 },
        { latitude: 0, longitude: -180.1 },
        { latitude: Number.NaN, longitude: 0 },
    ])("refuses %o", (value) => {
        expect(isValidCoordinate(value)).toBe(false);
    });
});
