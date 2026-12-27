import { readCurrentTimeZones } from "../utils/iana-time-zone.util.js";
import { formatOffsetText } from "../utils/offset-text.util.js";
import {
    parseFixedOffsetMinutes,
    readTimeZoneName,
} from "../utils/time-zone.util.js";

/**
 * Returns the current IANA name of a time zone, so that an old and a new name
 * become one, such as before it is stored or looked up in a list.
 *
 * Browsers and Node still report some zones by an older name: a user in India
 * can have `Asia/Calcutta` from `Intl`. Such a name, and an old alias such as
 * `US/Pacific`, becomes the name that {@link listTimeZones} has. A name of
 * that list stays, also when its clocks are the same as another zone's, so
 * `Europe/Oslo` does not become `Europe/Berlin`. The names of UTC, such as
 * `Etc/UTC`, `GMT` and `Zulu`, become `UTC`. Letter case is not read for these
 * names. A fixed offset is written as `+05:30`. Any other zone the runtime can
 * use, such as `CET` or `Etc/GMT+5`, is returned as it is, in the letter case it
 * was given in.
 *
 * The names are those of the IANA Time Zone Database, release 2026f. Nothing
 * throws and no input is mutated.
 *
 * @returns The current name, or `undefined` when the runtime has no such zone.
 * @example
 * normalizeTimeZone("Asia/Calcutta") // "Asia/Kolkata"
 * normalizeTimeZone("Europe/Kiev") // "Europe/Kyiv"
 * normalizeTimeZone("Europe/Oslo") // "Europe/Oslo"
 * normalizeTimeZone("Etc/UTC") // "UTC"
 * normalizeTimeZone("Mars/Olympus") // undefined
 * @see {@link listTimeZones} Lists the current names.
 * @see {@link getTimeZoneOfWindowsName} Returns the zone of a Windows name.
 * @see {@link isValidTimeZone} Reports whether `timeZone` is a zone this runtime can use.
 */
export function normalizeTimeZone(timeZone: string): string | undefined {
    const current = readCurrentTimeZones().get(timeZone.toLowerCase());
    if (current !== undefined) return current;

    const offsetMinutes = parseFixedOffsetMinutes(timeZone);
    if (offsetMinutes !== undefined) {
        return formatOffsetText({
            offsetMinutes,
            style: "extended",
            useZuluForZero: false,
        });
    }

    return readTimeZoneName({ timeZone });
}
