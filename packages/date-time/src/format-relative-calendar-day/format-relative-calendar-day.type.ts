import type { DateInputType } from "../types/date-input.type.js";
import type {
    LocaleOptionsType,
    NowOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";

/** How a nearby calendar day is written. */
export type FormatRelativeCalendarDayOptionsType = NowOptionsType &
    TimeZoneOptionsType &
    LocaleOptionsType & {
        /**
         * The length of the time.
         *
         * @defaultValue `"short"`
         */
        timeStyle?: "short" | "medium";
    };

export type FormatRelativeCalendarDayArgumentsType =
    FormatRelativeCalendarDayOptionsType & {
        /** The date to describe. */
        date: DateInputType;
    };
