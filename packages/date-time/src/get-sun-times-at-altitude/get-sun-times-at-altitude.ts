import type {
    GetSunTimesAtAltitudeArgumentsType,
    SunTimesAtAltitudeType,
} from "./get-sun-times-at-altitude.type.js";
import { findCrossing, findSolarNoonOfDay } from "../utils/sun.util.js";

/**
 * Returns when the sun passes an altitude in the morning and in the evening of
 * one day.
 *
 * Use it for a moment `getSunTimes` does not name: -12 is nautical and -18
 * astronomical twilight, 6 is a common end of the golden hour and -4 of the
 * blue hour, and a positive number is when the sun clears a hill. The
 * altitude is the geometric one, so sunrise is -0.833. The day is the same
 * one `getSunTimes` uses, and so is the accuracy, except on a day when the
 * sun only just reaches the altitude: the time can then be minutes off. Both
 * fields are absent when the sun stays above or below the altitude all day,
 * as in a northern summer night that never gets fully dark. Within about 11
 * km of a pole the sun can pass an altitude on its way up after solar noon,
 * or on its way down before it; that is left out. What `getSunTimes` cannot
 * use gives `undefined` here too, and so does an altitude that is not a
 * finite number from -90 to
 * 90. The input is not mutated.
 *
 * @example
 * getSunTimesAtAltitude({
 *     date: "2024-06-21T12:00:00Z",
 *     location: { latitude: 40.7, longitude: -74 },
 *     altitude: 6,
 *     timeZone: "America/New_York",
 * })?.setting // Date 2024-06-21T23:49, the start of the golden hour
 * @see {@link getSunTimes} Returns sunrise, sunset, solar noon and civil twilight.
 */
export function getSunTimesAtAltitude({
    date,
    location,
    altitude,
    timeZone,
}: GetSunTimesAtAltitudeArgumentsType): SunTimesAtAltitudeType | undefined {
    if (!(Math.abs(altitude) <= 90)) return undefined;

    const solarNoon = findSolarNoonOfDay({ date, location, timeZone });
    if (solarNoon === undefined) return undefined;

    const event = { solarNoon, location, altitude };
    const rising = findCrossing({ ...event, side: -1 });
    const setting = findCrossing({ ...event, side: 1 });

    return {
        ...(rising !== undefined && { rising }),
        ...(setting !== undefined && { setting }),
    };
}
