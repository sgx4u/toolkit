import type { ConfiguredHolidayType } from "../types/configured-holiday.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type IsHolidayArgumentsType = {
    /** The date to test. */
    date: DateInputType;
    /**
     * Holidays to match. A bare date has no name. Omit it for none.
     *
     * @defaultValue `[]`
     */
    holidays?: readonly (ConfiguredHolidayType | DateInputType)[];
    /**
     * Zone used to read the calendar day.
     *
     * @defaultValue The system time zone.
     */
    timeZone?: string;
    /**
     * When `true`, the result is `{ isHoliday, name? }` instead of a boolean.
     *
     * @defaultValue `false`
     */
    includeName?: boolean;
};

/** A holiday check that also carries the matched name. */
export type HolidayCheckType = {
    /** Whether the calendar day is in `holidays`. */
    isHoliday: boolean;
    /** The first matched holiday's name, when it has one. */
    name?: string;
};
