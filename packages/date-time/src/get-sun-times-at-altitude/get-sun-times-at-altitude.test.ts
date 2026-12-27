import { describe, expect, it } from "vitest";
import { getSunTimesAtAltitude } from "./get-sun-times-at-altitude.js";
import { getSunPosition } from "../get-sun-position/get-sun-position.js";
import { getSunTimes } from "../get-sun-times/get-sun-times.js";

const newYork = {
    date: "2024-06-21T12:00:00Z",
    location: { latitude: 40.7, longitude: -74 },
    timeZone: "America/New_York",
};

describe("getSunTimesAtAltitude", () => {
    it.each([6, -4, -12, -18])("finds the sun at %s degrees", (altitude) => {
        const times = getSunTimesAtAltitude({ ...newYork, altitude });

        for (const date of [times!.rising!, times!.setting!]) {
            expect(
                getSunPosition({ date, location: newYork.location })?.altitude,
            ).toBeCloseTo(altitude, 2);
        }
    });

    it.each([
        // Published by sunrise-sunset.org for Paris and Sydney.
        [-12, 48.85, 2.35, "2026-03-20T04:44:35Z", "2026-03-20T19:11:31Z"],
        [-18, 48.85, 2.35, "2026-03-20T04:06:15Z", "2026-03-20T19:49:51Z"],
        [-12, -33.87, 151.21, "2026-10-16T18:15:35Z", "2026-10-17T09:05:35Z"],
        [-18, -33.87, 151.21, "2026-10-16T17:44:19Z", "2026-10-17T09:36:51Z"],
    ])(
        "is within a minute of the published twilight at %s degrees, latitude %s",
        (altitude, latitude, longitude, rising, setting) => {
            const times = getSunTimesAtAltitude({
                date: `${setting.slice(0, 10)}T00:00:00Z`,
                location: { latitude, longitude },
                altitude,
                timeZone: "UTC",
            });

            expect(
                Math.abs(Number(times?.rising) - Date.parse(rising)),
            ).toBeLessThan(60_000);
            expect(
                Math.abs(Number(times?.setting) - Date.parse(setting)),
            ).toBeLessThan(60_000);
        },
    );

    it("finds the one crossing when the sun only just reaches the altitude", () => {
        const paris = getSunTimesAtAltitude({
            date: "2026-06-12T12:00:00Z",
            location: { latitude: 48.85, longitude: 2.35 },
            altitude: -18,
            timeZone: "UTC",
        });
        const south = getSunTimesAtAltitude({
            date: "2026-10-17T12:00:00Z",
            location: { latitude: -62.653, longitude: 1.745 },
            altitude: -18,
            timeZone: "UTC",
        });

        expect(paris?.rising?.toISOString()).toMatch(/^2026-06-11T23:5/);
        expect(paris?.setting).toBeUndefined();
        expect(south?.rising?.toISOString()).toMatch(/^2026-10-17T00:0/);
    });

    it("gives the setting of its example", () => {
        expect(
            getSunTimesAtAltitude({
                ...newYork,
                altitude: 6,
            })?.setting?.toISOString(),
        ).toMatch(/^2024-06-21T23:49/);
    });

    it("gives the instants of getSunTimes at their altitudes", () => {
        const named = getSunTimes(newYork);

        const horizon = getSunTimesAtAltitude({ ...newYork, altitude: -0.833 });
        const civil = getSunTimesAtAltitude({ ...newYork, altitude: -6 });

        expect(horizon).toEqual({
            rising: named?.sunrise,
            setting: named?.sunset,
        });
        expect(civil).toEqual({
            rising: named?.civilDawn,
            setting: named?.civilDusk,
        });
    });

    it("leaves both out when the sun does not cross the altitude", () => {
        const london = { latitude: 51.5, longitude: 0 };

        expect(
            getSunTimesAtAltitude({
                date: "2026-06-21T12:00:00Z",
                location: london,
                altitude: -18,
                timeZone: "UTC",
            }),
        ).toEqual({});
        expect(
            getSunTimesAtAltitude({
                date: "2026-06-21T12:00:00Z",
                location: london,
                altitude: 80,
                timeZone: "UTC",
            }),
        ).toEqual({});
    });

    it.each([91, -91, Number.NaN])(
        "returns undefined for an altitude of %s",
        (altitude) => {
            expect(
                getSunTimesAtAltitude({ ...newYork, altitude }),
            ).toBeUndefined();
        },
    );

    it("returns undefined for a date or location it cannot use", () => {
        expect(
            getSunTimesAtAltitude({ ...newYork, date: "nope", altitude: 6 }),
        ).toBeUndefined();
        expect(
            getSunTimesAtAltitude({
                ...newYork,
                location: { latitude: 0, longitude: 181 },
                altitude: 6,
            }),
        ).toBeUndefined();
    });
});
