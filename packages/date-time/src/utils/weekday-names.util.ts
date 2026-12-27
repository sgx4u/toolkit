import type { WeekdayType } from "../types/time.type.js";
import { cachedDateTimeFormat } from "./date-time-format-cache.util.js";

/** Weekday names starting on `weekStartsOn`. */
export function weekdayNames({
    locale,
    width,
    weekStartsOn,
}: {
    locale: string | readonly string[] | undefined;
    width: "long" | "short" | "narrow";
    weekStartsOn: WeekdayType;
}): string[] | undefined {
    const formatter = cachedDateTimeFormat({
        locale,
        options: {
            weekday: width,
            calendar: "gregory",
            timeZone: "UTC",
        },
    });
    if (formatter === undefined) return undefined;

    const names: string[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
        const day = 3 + ((weekStartsOn - 1 + offset) % 7);
        names.push(formatter.format(new Date(Date.UTC(2000, 0, day))));
    }

    return names;
}
