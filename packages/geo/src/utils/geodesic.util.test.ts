import { describe, expect, it } from "vitest";
import { getGeodesicLength } from "./geodesic.util.js";

const length = (
    fromLatitude: number,
    fromLongitude: number,
    toLatitude: number,
    toLongitude: number,
): number =>
    getGeodesicLength(
        { latitude: fromLatitude, longitude: fromLongitude },
        { latitude: toLatitude, longitude: toLongitude },
    );

/** A repeatable spread of places over the whole earth. */
function createPlace(turn: number): { latitude: number; longitude: number } {
    return {
        latitude: ((turn * 0.618034) % 1) * 180 - 90,
        longitude: ((turn * 0.414214) % 1) * 360 - 180,
    };
}

/** Vincenty's inverse formula, which is exact away from opposite places. */
function vincenty(
    from: { latitude: number; longitude: number },
    to: { latitude: number; longitude: number },
): number {
    const a = 6_378_137;
    const f = 1 / 298.257223563;
    const b = a * (1 - f);
    const radians = Math.PI / 180;
    const u1 = Math.atan((1 - f) * Math.tan(from.latitude * radians));
    const u2 = Math.atan((1 - f) * Math.tan(to.latitude * radians));
    const l = (to.longitude - from.longitude) * radians;
    let lambda = l;
    let sigma = 0;
    let cosSquared = 0;
    let cos2Middle = 0;
    for (let turn = 0; turn < 100; turn += 1) {
        const sinSigma = Math.hypot(
            Math.cos(u2) * Math.sin(lambda),
            Math.cos(u1) * Math.sin(u2) -
                Math.sin(u1) * Math.cos(u2) * Math.cos(lambda),
        );
        const cosSigma =
            Math.sin(u1) * Math.sin(u2) +
            Math.cos(u1) * Math.cos(u2) * Math.cos(lambda);
        sigma = Math.atan2(sinSigma, cosSigma);
        const sinAlpha =
            (Math.cos(u1) * Math.cos(u2) * Math.sin(lambda)) / sinSigma;
        cosSquared = 1 - sinAlpha * sinAlpha;
        cos2Middle = cosSigma - (2 * Math.sin(u1) * Math.sin(u2)) / cosSquared;
        const c = (f / 16) * cosSquared * (4 + f * (4 - 3 * cosSquared));
        lambda =
            l +
            (1 - c) *
                f *
                sinAlpha *
                (sigma +
                    c *
                        sinSigma *
                        (cos2Middle +
                            c * cosSigma * (2 * cos2Middle ** 2 - 1)));
    }
    const k = (cosSquared * (a * a - b * b)) / (b * b);
    const bigA = 1 + (k / 16384) * (4096 + k * (-768 + k * (320 - 175 * k)));
    const bigB = (k / 1024) * (256 + k * (-128 + k * (74 - 47 * k)));
    const delta =
        bigB *
        Math.sin(sigma) *
        (cos2Middle +
            (bigB / 4) *
                (Math.cos(sigma) * (2 * cos2Middle ** 2 - 1) -
                    (bigB / 6) *
                        cos2Middle *
                        (4 * Math.sin(sigma) ** 2 - 3) *
                        (4 * cos2Middle ** 2 - 3)));

    return b * bigA * (sigma - delta);
}

describe("getGeodesicLength", () => {
    // Values published with GeographicLib and by Geoscience Australia.
    it.each([
        [
            "Wellington to Salamanca",
            [-41.32, 174.81, 40.96, -5.5],
            19959679.267,
        ],
        ["New York to London", [40.6, -73.8, 51.6, -0.5], 5551759.4],
        ["nearly opposite", [0, 0, 0.5, 179.5], 19936288.579],
        ["across a hemisphere", [-30, 0, 29.9, 179.8], 19989832.828],
        [
            "Flinders Peak to Buninyong",
            [
                -37.95103341666667, 144.42486788888888, -37.65282113888889,
                143.92649552777777,
            ],
            54972.271,
        ],
        ["a quarter meridian", [0, 0, 90, 0], 10001965.729],
        ["a quarter of the equator", [0, 0, 0, 90], 10018754.171],
    ] as const)("matches %s", (_, [a, b, c, d], meters) => {
        expect(length(a, b, c, d)).toBeCloseTo(meters, 2);
        expect(length(c, d, a, b)).toBeCloseTo(meters, 2);
    });

    it("goes half a meridian between opposite places", () => {
        const half = 20003931.4586;

        expect(length(0, 0, 0, 180)).toBeCloseTo(half, 3);
        expect(length(-30, 0, 30, 180)).toBeCloseTo(half, 3);
        expect(length(90, 0, -90, 77)).toBeCloseTo(half, 3);
    });

    it("ignores the longitude of a pole and the side of the antimeridian", () => {
        expect(length(90, 123, 0, 0)).toBeCloseTo(10001965.729, 2);
        expect(length(10, 179.5, 10, -179.5)).toBeCloseTo(
            length(10, 0, 10, 1),
            6,
        );
        expect(length(5, 5, 5, 5)).toBe(0);
        expect(length(0, -180, 0, 180)).toBe(0);
    });

    it("agrees with Vincenty on random places that are not nearly opposite", () => {
        for (let turn = 0; turn < 2000; turn += 1) {
            const from = createPlace(turn * 2 + 1);
            const to = createPlace(turn * 2 + 2);
            const expected = vincenty(from, to);
            if (expected > 19_000_000) continue;

            expect(
                Math.abs(getGeodesicLength(from, to) - expected),
            ).toBeLessThan(0.001);
        }
    });

    it("ends with a sensible answer for every nearly opposite pair", () => {
        for (const latitude of [-60, -0.001, 0, 0.001, 30, 89.999, 90]) {
            for (const offset of [0, 1e-9, 0.001, 0.1, 0.5, 1]) {
                const meters = length(
                    latitude,
                    0,
                    -latitude + offset * (latitude > 0 ? 1 : -1),
                    180 - offset,
                );

                expect(meters).toBeGreaterThan(19_800_000);
                expect(meters).toBeLessThanOrEqual(20_003_931.459);
            }
        }
    });

    // GeographicLib 2 on the same pairs.
    it.each([
        [0, 0, 0, 17.96630568239043, 2000000],
        [1e-15, 0, 0, 17.9663, 1999999.3674],
        [0, 0, 1e-15, 20, 2226389.8159],
        [1e-7, 0, 0, 20, 2226389.8159],
        [-1e-6, 10, 1e-6, 50, 4452779.6317],
        [1e-5, 0, -1e-5, 100, 11131949.0793],
        [1e-3, 0, 0, 179, 19926188.7135],
        [5e-11, 0, 5e-11, 179.5, 19980861.9089],
    ])("holds next to the equator: %s, %s to %s, %s", (a, b, c, d, meters) => {
        expect(length(a, b, c, d)).toBeCloseTo(meters, 3);
        expect(length(c, d, a, b)).toBeCloseTo(meters, 3);
    });

    it("barely moves when a latitude is a hair off the equator", () => {
        for (let exponent = -15; exponent <= -8; exponent += 1) {
            for (const longitude of [0.001, 17.3, 90, 140.7, 179]) {
                for (const latitude of [10 ** exponent, -(10 ** exponent)]) {
                    // A degree of latitude is under 112 km.
                    const reach = 112_000 * 10 ** exponent + 1e-6;
                    const flat = length(0, 0, 0, longitude);

                    expect(
                        Math.abs(length(latitude, 0, 0, longitude) - flat),
                    ).toBeLessThan(reach);
                    expect(
                        Math.abs(
                            length(latitude, 0, latitude, longitude) - flat,
                        ),
                    ).toBeLessThan(2 * reach);
                }
            }
        }
    });
});
