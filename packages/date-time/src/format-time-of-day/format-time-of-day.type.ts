import type { TimeOfDayType } from "../types/time.type.js";
import type { LocaleOptionsType } from "../types/options.type.js";

/** How a time of day is written. */
export type FormatTimeOfDayOptionsType = LocaleOptionsType & {
    /**
     * Which fields are shown.
     *
     * @defaultValue `"minute"`
     */
    precision?: "minute" | "second" | "millisecond";
    /**
     * A 12-hour or 24-hour clock.
     *
     * @defaultValue The clock the locale uses.
     */
    hourCycle?: "h12" | "h23";
};

export type FormatTimeOfDayArgumentsType = FormatTimeOfDayOptionsType & {
    /** The time to format. */
    time: TimeOfDayType;
};
