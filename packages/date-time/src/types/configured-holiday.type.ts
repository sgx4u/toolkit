import type { DateInputType } from "./date-input.type.js";

/**
 * One holiday a calendar can close for.
 *
 * A date-only string is that calendar date in the time zone of the call.
 * `name` is optional.
 */
export type ConfiguredHolidayType = {
    /** The holiday's instant or calendar date. */
    date: DateInputType;
    /** A label returned when a caller asks for the holiday's name. */
    name?: string;
};
