import { describe, expect, it } from "vitest";
import { getSunTimes } from "../astronomy.js";

describe("getSunTimes", () => {
    it("puts sunrise before solar noon and sunset after it on the equator", () => {
        const times = getSunTimes({
            date: "2024-03-20T12:00:00Z",
            location: { latitude: 0, longitude: 0 },
            timeZone: "UTC",
        });
        expect(times).toBeDefined();
        if (times === undefined) {
            throw new Error("expected sun times");
        }
        expect(times.sunrise).toBeDefined();
        expect(times.sunset).toBeDefined();
        expect(times.civilDawn).toBeDefined();
        expect(times.civilDusk).toBeDefined();
        const sunrise = times.sunrise?.getTime() ?? 0;
        const sunset = times.sunset?.getTime() ?? 0;
        expect(sunrise).toBeLessThan(times.solarNoon.getTime());
        expect(sunset).toBeGreaterThan(times.solarNoon.getTime());
        expect(times.civilDawn?.getTime() ?? 0).toBeLessThan(sunrise);
        expect(
            Math.abs(sunrise - Date.parse("2024-03-20T06:04:00Z")),
        ).toBeLessThan(60_000);
        expect(
            Math.abs(
                times.solarNoon.getTime() - Date.parse("2024-03-20T12:07:27Z"),
            ),
        ).toBeLessThan(60_000);
    });

    it("omits sunrise during polar night", () => {
        const times = getSunTimes({
            date: "2024-12-21T12:00:00Z",
            location: { latitude: 80, longitude: 0 },
            timeZone: "UTC",
        });
        expect(times).toBeDefined();
        if (times === undefined) {
            throw new Error("expected sun times");
        }
        expect(times.sunrise).toBeUndefined();
        expect(times.sunset).toBeUndefined();
        expect(times.solarNoon).toBeInstanceOf(Date);
    });
});

describe("getSunTimes invalid location and date", () => {
    it.each([
        { scenario: "null", location: null as never, error: TypeError },
        {
            scenario: "a non-finite longitude",
            location: { latitude: 0, longitude: Number.NaN },
            error: TypeError,
        },
        {
            scenario: "a latitude above 90",
            location: { latitude: 91, longitude: 0 },
            error: RangeError,
        },
        {
            scenario: "a latitude below -90",
            location: { latitude: -91, longitude: 0 },
            error: RangeError,
        },
        {
            scenario: "a longitude above 180",
            location: { latitude: 0, longitude: 181 },
            error: RangeError,
        },
        {
            scenario: "a longitude below -180",
            location: { latitude: 0, longitude: -181 },
            error: RangeError,
        },
    ])("throws for $scenario", ({ location, error }) => {
        expect(() =>
            getSunTimes({
                date: "2026-06-15T00:00:00Z",
                location,
                timeZone: "UTC",
            }),
        ).toThrow(error);
    });

    it("returns undefined when the date is not usable", () => {
        expect(
            getSunTimes({
                date: "nope",
                location: { latitude: 0, longitude: 0 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("finds sun times before the year 2000", () => {
        const times = getSunTimes({
            date: "1990-03-20T12:00:00Z",
            location: { latitude: 0, longitude: 0 },
            timeZone: "UTC",
        });
        expect(times?.sunrise?.toISOString().slice(0, 10)).toBe("1990-03-20");
        expect(times?.sunset?.toISOString().slice(0, 10)).toBe("1990-03-20");
    });
});

describe("getSunTimes in zones far from their longitude", () => {
    const localDay = (date: Date | undefined, timeZone: string): string =>
        new Intl.DateTimeFormat("en-CA", { timeZone }).format(date);

    it.each([
        { timeZone: "Pacific/Apia", longitude: -171.75, latitude: -13.83 },
        { timeZone: "Pacific/Kiritimati", longitude: -157.4, latitude: 1.87 },
        { timeZone: "Pacific/Auckland", longitude: 174.76, latitude: -36.85 },
        { timeZone: "America/Anchorage", longitude: -149.9, latitude: 61.2 },
    ])(
        "returns the events of the civil day in $timeZone",
        ({ timeZone, ...location }) => {
            // The instant is already 2026-06-22 in Apia and Kiritimati.
            const times = getSunTimes({
                date: "2026-06-21T12:00:00Z",
                location,
                timeZone,
            });
            const civilDay = localDay(
                new Date("2026-06-21T12:00:00Z"),
                timeZone,
            );

            expect(localDay(times?.solarNoon, timeZone)).toBe(civilDay);
            expect(localDay(times?.sunrise, timeZone)).toBe(civilDay);
            expect(localDay(times?.sunset, timeZone)).toBe(civilDay);
        },
    );

    it("keeps solar noon within an hour of local noon", () => {
        const times = getSunTimes({
            date: "2026-06-22",
            location: { latitude: -13.83, longitude: -171.75 },
            timeZone: "Pacific/Apia",
        });
        const hour = Number(
            new Intl.DateTimeFormat("en-GB", {
                timeZone: "Pacific/Apia",
                hour: "2-digit",
                hourCycle: "h23",
            }).format(times?.solarNoon),
        );

        expect(hour).toBe(12);
    });
});

describe("getSunTimes at the limits of Date", () => {
    const location = { latitude: 10, longitude: 10 };

    it("returns undefined when solar noon is outside the range of Date", () => {
        expect(
            getSunTimes({
                date: new Date(-8.64e15),
                location,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("never returns an Invalid Date", () => {
        for (const date of [
            8.64e15,
            8.64e15 - 86_400_000,
            -8.64e15 + 86_400_000,
        ]) {
            const times = getSunTimes({ date, location, timeZone: "UTC" });
            for (const value of Object.values(times ?? {})) {
                expect(Number.isNaN(value.getTime())).toBe(false);
            }
        }
    });
});

describe("getSunTimes when solar noon is about twelve hours from local noon", () => {
    it("takes the solar noon that is nearer to local noon", () => {
        // Los Angeles noon is 20:00Z; solar noon at 62.4 degrees east is 08:04Z.
        const times = getSunTimes({
            date: "2029-02-05",
            location: { latitude: 0, longitude: 62.43866848759353 },
            timeZone: "America/Los_Angeles",
        });

        expect(
            Math.abs(
                (times?.solarNoon.getTime() ?? 0) -
                    Date.parse("2029-02-05T08:04:00Z"),
            ),
        ).toBeLessThan(120_000);
    });
});
