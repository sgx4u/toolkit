import type { LocaleOptionsType } from "../types/options.type.js";
import type { WeekdayType } from "../types/time.type.js";

/** How weekday names are requested. */
export type WeekdayNameOptionsType = LocaleOptionsType & {
    /**
     * The name length.
     *
     * @defaultValue `"long"`
     */
    width?: "long" | "short" | "narrow";
    /**
     * The ISO weekday that comes first.
     *
     * @defaultValue `1`
     */
    weekStartsOn?: WeekdayType;
};

export type GetWeekdayNamesArgumentsType = WeekdayNameOptionsType;
