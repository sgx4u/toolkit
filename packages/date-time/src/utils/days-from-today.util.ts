import type { DateInputType } from "../types/date-input.type.js";
import type {
    NowOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";
import { readDateInput, readNowInput } from "./date-input.util.js";
import { gregorianDayNumber } from "./gregorian.util.js";
import { readDateParts, resolveTimeZone } from "./time-zone.util.js";

/**
 * Counts the calendar days from today to a date, in the zone.
 *
 * @returns The days, negative before today, or `undefined` when `date`, `now`, or `timeZone` is not usable.
 */
export function daysFromToday({
    date,
    now,
    timeZone,
}: { date: DateInputType } & NowOptionsType & TimeZoneOptionsType):
    number | undefined {
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({ value: date, timeZone: zone });
    const reference = readNowInput({ now, timeZone: zone });
    if (instant === undefined || reference === undefined) return undefined;

    const [day, today] = [instant, reference].map((value) =>
        gregorianDayNumber(
            readDateParts({
                epochMilliseconds: value.getTime(),
                timeZone: zone,
            }),
        ),
    ) as [number, number];

    return day - today;
}
