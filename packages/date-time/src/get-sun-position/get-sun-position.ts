import { toDate } from "../to-date/to-date.js";
import type {
    GetSunPositionArgumentsType,
    SunPositionType,
} from "./get-sun-position.type.js";
import { isUsableLocation, readSunPosition } from "../utils/sun.util.js";

/**
 * Returns the height and the compass direction of the sun at an instant.
 *
 * Use it for the direction of a shadow, the light in a map or a room, or to
 * ask whether it is day: the sun is up when `altitude` is above about -0.833.
 * The altitude is the geometric one, without the bending of light in the air,
 * which lifts a sun at the horizon by about half a degree. Both angles are
 * within about 0.1° between the years 1900 and 2100. Near the point straight
 * overhead the direction is less exact, and at a pole it is measured from the
 * meridian of `longitude`. A date that is not a real date, or a coordinate
 * that is not a finite number in range, gives `undefined`. The input is not
 * mutated.
 * A date-only string is midnight in the system time zone.
 *
 * @example
 * getSunPosition({ date: "2024-06-21T17:00:00Z", location: { latitude: 40.7, longitude: -74 } })
 * // { altitude: 72.7, azimuth: 181.6 } (rounded)
 * @see {@link getSunTimes} Returns sunrise, sunset and solar noon.
 * @see {@link getSunTimesAtAltitude} Returns when the sun is at an altitude.
 */
export function getSunPosition({
    date,
    location,
}: GetSunPositionArgumentsType): SunPositionType | undefined {
    const timestamp = toDate(date)?.getTime();
    if (timestamp === undefined || !isUsableLocation(location)) {
        return undefined;
    }

    return readSunPosition({ timestamp, location });
}
