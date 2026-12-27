import type { DateInputType } from "../types/date-input.type.js";
import type { LocaleOptionsType } from "../types/options.type.js";

/** How a time zone name is written. */
export type FormatTimeZoneNameOptionsType = LocaleOptionsType & {
    /**
     * The `Intl` time zone name style.
     *
     * @defaultValue `"long"`
     */
    style?:
        | "long"
        | "short"
        | "shortOffset"
        | "longOffset"
        | "shortGeneric"
        | "longGeneric";
    /**
     * Names can change with daylight saving.
     *
     * @defaultValue The current time, read on each call.
     */
    at?: DateInputType;
};

export type FormatTimeZoneNameArgumentsType = FormatTimeZoneNameOptionsType & {
    /** An IANA name or a fixed offset. */
    timeZone: string;
};
