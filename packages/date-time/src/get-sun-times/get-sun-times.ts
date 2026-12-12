import type { SunTimesType } from "../types/astronomy.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { rangeError, typeError } from "../utils/error.util.js";
import {
    instantFromWallTime,
    readDateParts,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import type {
    SunLocationType,
    GetSunTimesArgumentsType,
} from "./get-sun-times.type.js";

const officialZenith = 90.833;
const civilZenith = 96;

/**
 * Returns sunrise, sunset, solar noon, and civil twilight for one day.
 *
 * The day is the civil day of `date` in `timeZone`. The events are those of
 * the solar day whose noon is nearest to local noon of that civil day, so a
 * zone far from the longitude of the place, such as Pacific/Apia, still gets
 * the events of its own day.
 *
 * The calculation is the NOAA solar-position approximation, iterated at the
 * candidate instant. `sunrise` and `sunset` are absent during polar day or
 * polar night. For latitudes between -65 and 65 the result is within about
 * one minute of the refraction-corrected sunrise. At the equator on the
 * March equinox that instant is near 06:04 UTC, because of the equation of
 * time and the 0.833° sunrise zenith, not 06:00.
 *
 * @returns The sun events for that day, or `undefined` when `date` is not usable or solar noon is outside the range of `Date`. An event outside that range is left out.
 * @throws {@link TypeError} When the location is not an object of numbers.
 * @throws {@link RangeError} When a coordinate is outside its range or `timeZone` is invalid.
 * @example
 * getSunTimes({
 *   date: "2024-06-21T12:00:00Z",
 *   location: { latitude: 40.7, longitude: -74 },
 *   timeZone: "America/New_York",
 * })?.solarNoon.toISOString();
 */
export function getSunTimes({
    date,
    location,
    timeZone,
}: GetSunTimesArgumentsType): SunTimesType | undefined {
    if (
        location === null ||
        typeof location !== "object" ||
        !Number.isFinite(location.latitude) ||
        !Number.isFinite(location.longitude)
    ) {
        throw typeError({
            functionName: "getSunTimes",
            argumentName: "location",
            requirement: "an object with latitude and longitude",
            value: location,
        });
    }

    if (location.latitude < -90 || location.latitude > 90) {
        throw rangeError({
            functionName: "getSunTimes",
            argumentName: "location.latitude",
            requirement: "a number from -90 to 90",
            value: location.latitude,
        });
    }

    if (location.longitude < -180 || location.longitude > 180) {
        throw rangeError({
            functionName: "getSunTimes",
            argumentName: "location.longitude",
            requirement: "a number from -180 to 180",
            value: location.longitude,
        });
    }

    const zone = resolveTimeZone({ functionName: "getSunTimes", timeZone });
    const instant = readDateInput({
        functionName: "getSunTimes",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    });
    const localNoon = instantFromWallTime({
        functionName: "getSunTimes",
        parts: {
            year: parts.year,
            month: parts.month,
            day: parts.day,
            hour: 12,
            minute: 0,
            second: 0,
            millisecond: 0,
        },
        timeZone: zone,
        disambiguation: "compatible",
    });
    const utcMidnight =
        Math.floor(localNoon / MILLISECONDS_PER_DAY) * MILLISECONDS_PER_DAY;
    const firstNoonUTC =
        utcMidnight +
        Math.round(
            (localNoon -
                utcMidnight -
                (720 - 4 * location.longitude) * 60_000) /
                MILLISECONDS_PER_DAY,
        ) *
            MILLISECONDS_PER_DAY +
        12 * 3_600_000;
    const firstNoon = refinedEvent({
        noonUTC: firstNoonUTC,
        location,
        side: 0,
    });
    if (firstNoon === undefined) return undefined;

    // The rough guess ignores the equation of time; pick the nearer solar day.
    const noonUTC =
        firstNoonUTC +
        Math.round((localNoon - firstNoon.getTime()) / MILLISECONDS_PER_DAY) *
            MILLISECONDS_PER_DAY;
    const solarNoon =
        noonUTC === firstNoonUTC
            ? firstNoon
            : refinedEvent({ noonUTC, location, side: 0 });
    if (solarNoon === undefined) return undefined;

    const result: SunTimesType = { solarNoon };
    const sunrise = refinedEvent({
        noonUTC,
        location,
        side: -1,
        zenith: officialZenith,
    });
    const sunset = refinedEvent({
        noonUTC,
        location,
        side: 1,
        zenith: officialZenith,
    });
    const civilDawn = refinedEvent({
        noonUTC,
        location,
        side: -1,
        zenith: civilZenith,
    });
    const civilDusk = refinedEvent({
        noonUTC,
        location,
        side: 1,
        zenith: civilZenith,
    });
    if (sunrise !== undefined) {
        result.sunrise = sunrise;
    }

    if (sunset !== undefined) {
        result.sunset = sunset;
    }

    if (civilDawn !== undefined) {
        result.civilDawn = civilDawn;
    }

    if (civilDusk !== undefined) {
        result.civilDusk = civilDusk;
    }

    return result;
}

/**
 * Refines one sun event by reading the sun position at the candidate time.
 *
 * `side` is `-1` before noon, `1` after noon, and `0` for solar noon.
 *
 * @param noonUTC - UTC noon of the civil day.
 * @param side - Which side of noon to solve.
 * @param zenith - The zenith angle. Omit it for solar noon.
 * @returns The event, or `undefined` when the sun does not cross `zenith`.
 */
function refinedEvent({
    noonUTC,
    location,
    side,
    zenith,
}: {
    noonUTC: number;
    location: SunLocationType;
    side: -1 | 0 | 1;
    zenith?: number | undefined;
}): Date | undefined {
    let minutes = 720 - 4 * location.longitude;
    for (let iteration = 0; iteration < 3; iteration += 1) {
        const position = sunPosition(
            (noonUTC - 12 * 3_600_000 + minutes * 60_000) /
                MILLISECONDS_PER_DAY +
                2_440_587.5,
        );
        const solarNoonMinutes =
            720 - 4 * location.longitude - position.equationOfTimeMinutes;
        if (side === 0 || zenith === undefined) {
            minutes = solarNoonMinutes;
            continue;
        }

        const angle = hourAngle({
            latitude: location.latitude,
            declination: position.declinationDegrees,
            zenith,
        });
        if (angle === undefined) return undefined;

        minutes = solarNoonMinutes + side * angle * 4;
    }

    return dateFromMinutes({ noonUTC, minutesFromUTCMidnight: minutes });
}

function sunPosition(julianDay: number): {
    declinationDegrees: number;
    equationOfTimeMinutes: number;
} {
    const century = (julianDay - 2_451_545) / 36_525;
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

    return { declinationDegrees, equationOfTimeMinutes };
}

/**
 * @param latitude - Degrees north.
 * @param declination - The sun's declination in degrees.
 * @param zenith - The zenith angle in degrees.
 * @returns The hour angle in degrees, or `undefined` when the sun does not cross that zenith.
 */
function hourAngle({
    latitude,
    declination,
    zenith,
}: {
    latitude: number;
    declination: number;
    zenith: number;
}): number | undefined {
    const latitudeRadians = radians(latitude);
    const declinationRadians = radians(declination);
    const cosine =
        Math.cos(radians(zenith)) /
            (Math.cos(latitudeRadians) * Math.cos(declinationRadians)) -
        Math.tan(latitudeRadians) * Math.tan(declinationRadians);
    if (cosine > 1 || cosine < -1) return undefined;

    return degrees(Math.acos(cosine));
}

/**
 * @param noonUTC - UTC noon of the civil day, used as the day anchor.
 * @param minutesFromUTCMidnight - Minutes from 00:00 UTC, which may fall outside 0 through 1440.
 */
function dateFromMinutes({
    noonUTC,
    minutesFromUTCMidnight,
}: {
    noonUTC: number;
    minutesFromUTCMidnight: number;
}): Date | undefined {
    const UTCMidnight = noonUTC - 12 * 3_600_000;
    return dateFromInstant(UTCMidnight + minutesFromUTCMidnight * 60_000);
}

/** @param degreesValue - An angle in degrees. */
function radians(degreesValue: number): number {
    return (degreesValue * Math.PI) / 180;
}

/** @param radiansValue - An angle in radians. */
function degrees(radiansValue: number): number {
    return (radiansValue * 180) / Math.PI;
}

/** @param degreesValue - An angle that may fall outside 0 through 360. */
function wrap360(degreesValue: number): number {
    const wrapped = degreesValue % 360;
    return wrapped < 0 ? wrapped + 360 : wrapped;
}
