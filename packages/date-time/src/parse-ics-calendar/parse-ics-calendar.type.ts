import type { TimeZoneOptionsType } from "../types/options.type.js";

export type ParseIcsCalendarArgumentsType = TimeZoneOptionsType & {
    /** The iCalendar text. */
    value: string;
};
