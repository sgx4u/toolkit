import type { DateInputType } from "../types/date-input.type.js";

/** Where a February 29 anniversary falls in a common year. */
export type LeapDayBirthdayType = "february-28" | "march-1";

export type GetAgeArgumentsType = {
    /** The start of the age. */
    birthDate: DateInputType;
    /**
     * The instant to use instead of the current time.
     *
     * @defaultValue `Date.now()`, read on each call.
     */
    now?: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). Age is counted on calendar days in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
    /**
     * Where a February 29 birthday is reached in a common year.
     *
     * @defaultValue `"march-1"`
     */
    leapDayBirthdayInCommonYears?: LeapDayBirthdayType;
};
