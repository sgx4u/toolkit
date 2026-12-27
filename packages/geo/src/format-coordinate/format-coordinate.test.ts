import { describe, expect, it } from "vitest";
import { formatCoordinate } from "./format-coordinate.js";

const format = "degreesMinutesSeconds";

describe("formatCoordinate", () => {
    it("writes decimal degrees", () => {
        const coordinate = { latitude: -33.8688, longitude: 151.2093 };

        expect(formatCoordinate({ coordinate })).toBe("-33.868800, 151.209300");
        expect(formatCoordinate({ coordinate, precision: 0 })).toBe("-34, 151");
    });

    it("carries rounded seconds into minutes and degrees", () => {
        const coordinate = { latitude: 9.9999999, longitude: -0.0000001 };

        expect(formatCoordinate({ coordinate, format })).toBe(
            "10°0′0.0″N, 0°0′0.0″E",
        );
    });

    it("has no negative zero", () => {
        const coordinate = { latitude: -0.0000001, longitude: -0 };

        expect(formatCoordinate({ coordinate, precision: 2 })).toBe(
            "0.00, 0.00",
        );
    });

    it("writes the poles and wraps the longitude", () => {
        expect(
            formatCoordinate({
                coordinate: { latitude: -90, longitude: 190 },
                format,
                precision: 0,
            }),
        ).toBe("90°0′0″S, 170°0′0″W");
    });

    it("refuses a bad coordinate or precision", () => {
        const coordinate = { latitude: 0, longitude: 0 };

        expect(() =>
            formatCoordinate({ coordinate: { latitude: 91, longitude: 0 } }),
        ).toThrow("formatCoordinate: coordinate.latitude");
        expect(() => formatCoordinate({ coordinate, precision: 11 })).toThrow(
            "formatCoordinate: precision must be a whole number from 0 to 10, received 11",
        );
    });
});
