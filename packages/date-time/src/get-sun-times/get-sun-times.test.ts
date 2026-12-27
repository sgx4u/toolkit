import { describe, expect, it } from "vitest";
import { getSunTimes } from "./get-sun-times.js";

describe("getSunTimes", () => {
    it("matches every documented example", () => {
        expect(
            getSunTimes({
                date: "2024-03-20T12:00:00Z",
                location: { latitude: 0, longitude: 0 },
                timeZone: "UTC",
            })?.sunrise?.toISOString(),
        ).toBe("2024-03-20T06:04:01.924Z");
        expect(
            getSunTimes({
                date: "2024-06-21T12:00:00Z",
                location: { latitude: 40.7, longitude: -74 },
                timeZone: "America/New_York",
            })?.solarNoon.toISOString(),
        ).toBe("2024-06-21T16:57:58.186Z");
        expect(
            getSunTimes({
                date: "2024-06-21T12:00:00Z",
                location: { latitude: 90, longitude: 0 },
                timeZone: "UTC",
            })?.sunrise,
        ).toBeUndefined();
    });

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

    it("returns undefined for a location or date that is not usable", () => {
        expect(
            getSunTimes({
                date: "2026-06-15T00:00:00Z",
                location: { latitude: 0, longitude: Number.NaN },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getSunTimes({
                date: "2026-06-15T00:00:00Z",
                location: { latitude: 91, longitude: 0 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getSunTimes({
                date: "2026-06-15T00:00:00Z",
                location: { latitude: -91, longitude: 0 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getSunTimes({
                date: "2026-06-15T00:00:00Z",
                location: { latitude: 0, longitude: 181 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getSunTimes({
                date: "2026-06-15T00:00:00Z",
                location: { latitude: 0, longitude: -181 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getSunTimes({
                date: "nope",
                location: { latitude: 0, longitude: 0 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getSunTimes({
                date: "2026-06-15T00:00:00Z",
                location: { latitude: 0, longitude: 0 },
                timeZone: "Mars/Base",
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

describe("getSunTimes far from the equator", () => {
    // Sunrise and sunset of the US Naval Observatory, in UTC.
    it.each([
        [64.15, -21.94, "2026-06-21", "06-21T02:55", "06-22T00:04"],
        [64.15, -21.94, "2026-12-21", "12-21T11:22", "12-21T15:29"],
        [-60, 0, "2026-06-21", "06-21T09:06", "06-21T14:58"],
        [-60, 0, "2026-12-21", "12-21T02:32", "12-21T21:24"],
    ])(
        "matches the published times at %s, %s on %s",
        (latitude, longitude, date, sunrise, sunset) => {
            const times = getSunTimes({
                date: `${date}T12:00:00Z`,
                location: { latitude, longitude },
                timeZone: "UTC",
            });
            const minutesFrom = (
                actual: Date | undefined,
                expected: string,
            ): number =>
                Math.abs(Number(actual) - Date.parse(`2026-${expected}Z`)) /
                60_000;

            expect(minutesFrom(times?.sunrise, sunrise)).toBeLessThan(1);
            expect(minutesFrom(times?.sunset, sunset)).toBeLessThan(1);
        },
    );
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

    it("does not mutate a frozen location or arguments object", () => {
        const location = Object.freeze({ latitude: 0, longitude: 0 });
        const input = Object.freeze({
            date: "2024-03-20T12:00:00Z",
            location,
            timeZone: "UTC",
        });

        expect(getSunTimes(input)?.sunrise).toBeDefined();
        expect(location).toEqual({ latitude: 0, longitude: 0 });
    });

    it("returns for a date thousands of years away", () => {
        const times = getSunTimes({
            date: 1.7e15,
            location: { latitude: 40, longitude: 0 },
            timeZone: "UTC",
        });

        expect(Number(times?.sunset)).toBeGreaterThan(Number(times?.sunrise));
    });

    it("reads a date-only string in the system zone without a time zone", () => {
        const location = { latitude: 13.08, longitude: 80.27 };
        const { timeZone } = Intl.DateTimeFormat().resolvedOptions();

        expect(getSunTimes({ date: "2024-03-20", location })).toEqual(
            getSunTimes({ date: "2024-03-20", location, timeZone }),
        );
    });

    it("leaves out the events that fall outside the Date range", () => {
        const times = getSunTimes({
            date: -8_639_996_284_800_000,
            location: { latitude: 0, longitude: 100 },
            timeZone: "+05:00",
        });

        expect(Object.keys(times ?? {}).sort()).toEqual([
            "civilDusk",
            "solarNoon",
            "sunset",
        ]);
    });

    it("leaves out a sunrise after solar noon at the South Pole", () => {
        for (const day of ["2026-09-20", "2026-09-21"]) {
            expect(
                Object.keys(
                    getSunTimes({
                        date: `${day}T12:00:00Z`,
                        location: { latitude: -90, longitude: 0 },
                        timeZone: "UTC",
                    })!,
                ),
            ).toEqual(["solarNoon"]);
        }
    });
});
