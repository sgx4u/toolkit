import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import {
    maximumZoneCacheSize,
    offsetMillisecondsAt,
} from "./time-zone.util.js";

const skippedDaysByZone = /* @__PURE__ */ new Map<string, readonly number[]>();

/**
 * The civil days a zone never had because it moved across the date line, as
 * Pacific/Apia lost 2011-12-30.
 *
 * The offset is sampled every ten years. Daylight saving moves it by far
 * less than half a day, so only a move across the date line shows up, and
 * no zone has made two of those within ten years.
 *
 * @returns Day numbers counted from 1970-01-01.
 */
export function skippedDaysOf(timeZone: string): readonly number[] {
    const known = skippedDaysByZone.get(timeZone);
    if (known !== undefined) return known;

    const offsetAt = (epochMilliseconds: number): number =>
        Math.round(offsetMillisecondsAt({ epochMilliseconds, timeZone }));
    const days: number[] = [];
    for (let year = 1840; year < 2040; year += 10) {
        let low = Date.UTC(year, 0, 1);
        let high = Date.UTC(year + 10, 0, 1);
        const limit = offsetAt(low) + MILLISECONDS_PER_DAY / 2;
        if (offsetAt(high) <= limit) continue;

        while (high - low > 1) {
            const middle = low + Math.floor((high - low) / 2);
            if (offsetAt(middle) > limit) {
                high = middle;
            } else {
                low = middle;
            }
        }

        const before = high + offsetAt(low);
        const after = high + offsetAt(high);
        for (
            let day = Math.ceil(before / MILLISECONDS_PER_DAY);
            (day + 1) * MILLISECONDS_PER_DAY <= after;
            day += 1
        ) {
            days.push(day);
        }
    }

    if (skippedDaysByZone.size >= maximumZoneCacheSize) {
        skippedDaysByZone.clear();
    }

    skippedDaysByZone.set(timeZone, days);

    return days;
}
