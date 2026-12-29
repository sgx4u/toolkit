import { createDate } from "../create-date/create-date.js";
import { getDateParts } from "../get-date-parts/get-date-parts.js";
import type { DateInputType } from "../types/date-input.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import type { SunLocationType } from "../types/astronomy.type.js";
import { degrees, radians, wrap360 } from "./angle.util.js";
import { toCenturies } from "./century.util.js";

/** Milliseconds the sun needs to pass one degree of longitude. */
const MILLISECONDS_PER_DEGREE = 240_000;

/** Whether both coordinates are finite and in range. */
export function isUsableLocation(location: SunLocationType): boolean {
    return (
        Number.isFinite(location.latitude) &&
        Number.isFinite(location.longitude) &&
        Math.abs(location.latitude) <= 90 &&
        Math.abs(location.longitude) <= 180
    );
}

/**
 * Finds the solar noon of a civil day: the one nearest to local noon.
 *
 * @returns The solar noon, or `undefined` when the date, the zone or the location is not usable or solar noon is outside the range of `Date`.
 */
export function findSolarNoonOfDay({
    date,
    location,
    timeZone,
}: {
    date: DateInputType;
    location: SunLocationType;
    timeZone: string | undefined;
}): Date | undefined {
    if (!isUsableLocation(location)) return undefined;

    const zone = timeZone === undefined ? {} : { timeZone };
    const parts = getDateParts({ date, ...zone });
    if (parts === undefined) return undefined;

    const { year, month, day } = parts;
    const localNoon = createDate({
        year,
        month,
        day,
        hour: 12,
        ...zone,
    })?.getTime();
    if (localNoon === undefined) return undefined;

    const utcMidnight =
        Math.floor(localNoon / MILLISECONDS_PER_DAY) * MILLISECONDS_PER_DAY;
    const firstNoonUtc =
        utcMidnight +
        Math.round(
            (localNoon -
                utcMidnight -
                (720 - 4 * location.longitude) * 60_000) /
                MILLISECONDS_PER_DAY,
        ) *
            MILLISECONDS_PER_DAY +
        12 * 3_600_000;
    const firstNoon = findSolarNoon({ noonUtc: firstNoonUtc, location });
    if (firstNoon === undefined) return undefined;

    // The rough guess ignores the equation of time; pick the nearer solar day.
    const noonUtc =
        firstNoonUtc +
        Math.round((localNoon - firstNoon.getTime()) / MILLISECONDS_PER_DAY) *
            MILLISECONDS_PER_DAY;

    return noonUtc === firstNoonUtc
        ? firstNoon
        : findSolarNoon({ noonUtc, location });
}

/** Solar noon of the day whose noon UTC is `noonUtc`, or `undefined` when it is outside the range of `Date`. */
function findSolarNoon({
    noonUtc,
    location,
}: {
    noonUtc: number;
    location: SunLocationType;
}): Date | undefined {
    const meanNoon = noonUtc - location.longitude * MILLISECONDS_PER_DEGREE;
    let noon = meanNoon;
    for (let step = 0; step < 3; step += 1) {
        noon = meanNoon - readSun(noon).equationOfTimeMinutes * 60_000;
    }

    const date = new Date(noon);

    return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Finds when the sun passes an altitude in the half day before (`side` is -1)
 * or after (`side` is 1) solar noon.
 *
 * The sun is lowest half a day from noon and highest at noon, so halving the
 * time between the two always reaches the crossing, also when the sun only
 * just touches the altitude.
 *
 * @returns The instant, or `undefined` when the sun does not cross the altitude or the instant is outside the range of `Date`.
 */
export function findCrossing({
    solarNoon,
    location,
    altitude,
    side,
}: {
    solarNoon: Date;
    location: SunLocationType;
    altitude: number;
    side: -1 | 1;
}): Date | undefined {
    let high = solarNoon.getTime();
    let low = high + (side * MILLISECONDS_PER_DAY) / 2;
    const isAbove = (timestamp: number): boolean =>
        readSunPosition({ timestamp, location }).altitude >= altitude;
    if (!isAbove(high) || isAbove(low)) return undefined;

    // 29 halvings of half a day leave less than a tenth of a millisecond.
    for (let step = 0; step < 29; step += 1) {
        const middle = (high + low) / 2;
        if (isAbove(middle)) high = middle;
        else low = middle;
    }

    const date = new Date(Math.round(high));

    return Number.isNaN(date.getTime()) ? undefined : date;
}

/** The altitude and azimuth of the sun in degrees at a timestamp. */
export function readSunPosition({
    timestamp,
    location,
}: {
    timestamp: number;
    location: SunLocationType;
}): { altitude: number; azimuth: number } {
    const { declinationDegrees, equationOfTimeMinutes } = readSun(timestamp);
    const hourAngle = radians(
        ((timestamp / MILLISECONDS_PER_DAY) % 1) * 360 +
            equationOfTimeMinutes / 4 +
            location.longitude -
            180,
    );
    const latitude = radians(location.latitude);
    const declination = radians(declinationDegrees);
    const sine =
        Math.sin(latitude) * Math.sin(declination) +
        Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle);

    return {
        // Rounding can push the sine just past 1 when the sun is overhead.
        altitude: degrees(Math.asin(Math.min(1, Math.max(-1, sine)))),
        azimuth: wrap360(
            180 +
                degrees(
                    Math.atan2(
                        Math.sin(hourAngle),
                        Math.cos(hourAngle) * Math.sin(latitude) -
                            Math.tan(declination) * Math.cos(latitude),
                    ),
                ),
        ),
    };
}

/**
 * Position of the sun at a timestamp: its declination, the equation of time
 * and the longitude before nutation, which cancels out against the moon's.
 */
export function readSun(timestamp: number): {
    declinationDegrees: number;
    equationOfTimeMinutes: number;
    longitudeDegrees: number;
} {
    const century = toCenturies(timestamp);
    const meanLongitude = wrap360(
        280.46646 + century * (36_000.76983 + century * 0.0003032),
    );
    const meanAnomaly =
        357.52911 + century * (35_999.05029 - 0.0001537 * century);
    const eccentricity =
        0.016708634 - century * (0.000042037 + 0.0000001267 * century);
    const anomalyRadians = radians(meanAnomaly);
    const center =
        Math.sin(anomalyRadians) *
            (1.914602 - century * (0.004817 + 0.000014 * century)) +
        Math.sin(2 * anomalyRadians) * (0.019993 - 0.000101 * century) +
        Math.sin(3 * anomalyRadians) * 0.000289;
    const trueLongitude = meanLongitude + center;
    const omega = 125.04 - 1934.136 * century;
    const apparentLongitude =
        trueLongitude - 0.00569 - 0.00478 * Math.sin(radians(omega));
    const meanObliquity =
        23 +
        (26 +
            (21.448 -
                century * (46.815 + century * (0.00059 - century * 0.001813))) /
                60) /
            60;
    const correctedObliquity =
        meanObliquity + 0.00256 * Math.cos(radians(omega));
    const declinationDegrees = degrees(
        Math.asin(
            Math.sin(radians(correctedObliquity)) *
                Math.sin(radians(apparentLongitude)),
        ),
    );
    const tangentSquared = Math.tan(radians(correctedObliquity / 2)) ** 2;
    const longitudeRadians = radians(meanLongitude);
    const equationOfTimeMinutes =
        4 *
        degrees(
            tangentSquared * Math.sin(2 * longitudeRadians) -
                2 * eccentricity * Math.sin(anomalyRadians) +
                4 *
                    eccentricity *
                    tangentSquared *
                    Math.sin(anomalyRadians) *
                    Math.cos(2 * longitudeRadians) -
                0.5 *
                    tangentSquared *
                    tangentSquared *
                    Math.sin(4 * longitudeRadians) -
                1.25 *
                    eccentricity *
                    eccentricity *
                    Math.sin(2 * anomalyRadians),
        );

    return {
        declinationDegrees,
        equationOfTimeMinutes,
        longitudeDegrees: trueLongitude - 0.00569,
    };
}
