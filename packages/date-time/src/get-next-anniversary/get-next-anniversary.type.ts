import type { DateInputType } from "../types/date-input.type.js";
import type { LeapDayBirthdayType } from "../get-age/get-age.type.js";

export type GetNextAnniversaryArgumentsType = {
    /** The original date. It may be later than `now`. */
    date: DateInputType;
    /**
     * The instant to use instead of the current time.
     *
     * @defaultValue `Date.now()`, read on each call.
     */
    now?: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The anniversary is the start of that calendar day in this
     * zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
    /**
     * Where a February 29 anniversary falls in a common year.
     *
     * @defaultValue `"march-1"`
     */
    leapDayBirthdayInCommonYears?: LeapDayBirthdayType;
    /**
     * Whether today's anniversary counts as the next one.
     *
     * @defaultValue `true`
     */
    includeToday?: boolean;
};
