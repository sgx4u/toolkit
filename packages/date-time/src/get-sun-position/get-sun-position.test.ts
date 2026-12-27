import { describe, expect, it } from "vitest";
import { getSunPosition } from "./get-sun-position.js";
import { getSunTimes } from "../get-sun-times/get-sun-times.js";

describe("getSunPosition", () => {
    it("gives the altitude and the compass direction", () => {
        const position = getSunPosition({
            date: "2024-06-21T17:00:00Z",
            location: { latitude: 40.7, longitude: -74 },
        });

        expect(position?.altitude).toBeCloseTo(72.7, 1);
        expect(position?.azimuth).toBeCloseTo(181.6, 1);
    });

    it("matches the published example of the NREL solar position algorithm", () => {
        // 2003-10-17 12:30:30 at UTC-7: zenith 50.11 with refraction, azimuth 194.34.
        const position = getSunPosition({
            date: "2003-10-17T19:30:30Z",
            location: { latitude: 39.742476, longitude: -105.1786 },
        });

        expect(position?.altitude).toBeCloseTo(39.87, 1);
        expect(position?.azimuth).toBeCloseTo(194.34, 1);
    });

    it.each([0, 51.5, -33.9, 60])(
        "agrees with getSunTimes at latitude %s",
        (latitude) => {
            const location = { latitude, longitude: 20 };
            const times = getSunTimes({
                date: "2026-04-10T12:00:00Z",
                location,
                timeZone: "UTC",
            });
            const sunrise = getSunPosition({ date: times!.sunrise!, location });
            const noon = getSunPosition({ date: times!.solarNoon, location });
            const sunset = getSunPosition({ date: times!.sunset!, location });

            expect(sunrise?.altitude).toBeCloseTo(-0.833, 2);
            expect(sunset?.altitude).toBeCloseTo(-0.833, 2);
            expect(sunrise?.azimuth).toBeLessThan(90);
            expect(sunset?.azimuth).toBeGreaterThan(270);
            expect(noon?.altitude).toBeCloseTo(
                90 - Math.abs(latitude - 8.04),
                1,
            );
        },
    );

    it("tells polar day from polar night at solar noon", () => {
        const location = { latitude: 80, longitude: 0 };
        const altitudeAt = (date: string): number =>
            getSunPosition({ date, location })?.altitude ?? 0;

        expect(altitudeAt("2026-06-21T12:00:00Z")).toBeGreaterThan(0);
        expect(altitudeAt("2026-12-21T12:00:00Z")).toBeLessThan(0);
    });

    it("gives finite angles at the poles", () => {
        for (const latitude of [90, -90]) {
            const position = getSunPosition({
                date: "2026-06-21T12:00:00Z",
                location: { latitude, longitude: 0 },
            });

            expect(Math.abs(position?.altitude ?? 0)).toBeCloseTo(23.4, 1);
            expect(position?.azimuth).toBeGreaterThanOrEqual(0);
            expect(position?.azimuth).toBeLessThan(360);
        }
    });

    it("works before 1970", () => {
        const position = getSunPosition({
            date: "1950-06-21T12:00:00Z",
            location: { latitude: 51.5, longitude: 0 },
        });

        expect(position?.altitude).toBeCloseTo(61.9, 1);
        expect(position?.azimuth).toBeCloseTo(179.2, 0);
    });

    // Airless altitude and azimuth of JPL Horizons at 51.5° north, 0° east.
    it.each([
        ["1900-06-21T12:00Z", 61.948, 179.308],
        ["1900-12-21T10:00Z", 10.69, 152.607],
        ["2100-03-20T09:00Z", 25.134, 126.297],
        ["2100-12-21T14:00Z", 10.424, 208.268],
    ])("matches the published position at %s", (date, altitude, azimuth) => {
        const position = getSunPosition({
            date,
            location: { latitude: 51.5, longitude: 0 },
        });

        expect(Math.abs((position?.altitude ?? 0) - altitude)).toBeLessThan(
            0.1,
        );
        expect(Math.abs((position?.azimuth ?? 0) - azimuth)).toBeLessThan(0.1);
    });

    it("returns undefined for a date or location it cannot use", () => {
        const location = { latitude: 0, longitude: 0 };
        const date = "2026-06-21T12:00:00Z";

        expect(getSunPosition({ date: "nope", location })).toBeUndefined();
        expect(
            getSunPosition({ date, location: { latitude: 91, longitude: 0 } }),
        ).toBeUndefined();
        expect(
            getSunPosition({
                date,
                location: { latitude: 0, longitude: Number.NaN },
            }),
        ).toBeUndefined();
    });

    it("measures the direction at a pole from the meridian of the longitude", () => {
        const date = "2026-06-21T12:00:00Z";
        const at = (longitude: number): number =>
            getSunPosition({ date, location: { latitude: 90, longitude } })!
                .azimuth;

        expect((at(30) - at(0) + 360) % 360).toBeCloseTo(30, 6);
    });
});
