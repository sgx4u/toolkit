import type { SeasonType } from "../types/season.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetSeasonArgumentsType } from "./get-season.type.js";

const seasons: readonly SeasonType[] = ["winter", "spring", "summer", "autumn"];

/**
 * Returns the season for a date.
 *
 * The call takes the date itself or one arguments object. Northern
 * meteorological seasons are spring in March through May, summer in June
 * through August, autumn in September through November, and winter in
 * December through February. Astronomical boundaries are about 20 March, 21
 * June, 22 September, and 21 December, accurate to about a day. The southern
 * hemisphere uses the same boundaries and the opposite name for both methods,
 * so the astronomical `"spring"` of the north is `"autumn"` in the south. The
 * season is read from the wall-clock date in `timeZone`. A date that is not a
 * real date or a time zone the runtime cannot use gives `undefined`. The
 * input is not mutated.
 *
 * @example
 * getSeason({ date: "2026-07-01T00:00:00Z", timeZone: "UTC" }) // "summer"
 * getSeason({ date: "2026-07-01T00:00:00Z", timeZone: "UTC", hemisphere: "southern" }) // "winter"
 * getSeason({ date: "2026-03-01T00:00:00Z", timeZone: "UTC" }) // "spring"
 * getSeason({ date: "2026-03-01T00:00:00Z", timeZone: "UTC", method: "astronomical" }) // "winter"
 * @see {@link getQuarter} Returns the calendar quarter of a date.
 */
export function getSeason(
    input: DateInputType | GetSeasonArgumentsType,
): SeasonType | undefined {
    const {
        date,
        hemisphere = "northern",
        method = "meteorological",
        timeZone: timeZoneOption,
    }: GetSeasonArgumentsType = isArgumentsObject(input)
        ? input
        : { date: input };

    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const instant = readDateInput({ value: date, timeZone });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone,
    });
    // March opens the first season of the year on the calendar months.
    const index =
        method === "astronomical"
            ? astronomicalSeasonIndex(parts)
            : Math.floor((parts.month % 12) / 3);
    const shift = hemisphere === "southern" ? 2 : 0;

    return seasons[(index + shift) % 4];
}

/**
 * The northern season by the usual start days, 20 March, 21 June,
 * 22 September and 21 December.
 *
 * @returns `0` for winter through `3` for autumn.
 */
function astronomicalSeasonIndex({
    month,
    day,
}: {
    month: number;
    day: number;
}): number {
    const monthDay = month * 100 + day;
    if (monthDay >= 1221) return 0;

    return [320, 621, 922].filter((start) => monthDay >= start).length;
}
