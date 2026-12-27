import type { DateInputType } from "../types/date-input.type.js";
import type {
    NowOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";

/**
 * A group key for a date relative to `now`.
 *
 * A date older than 30 calendar days is its month as `YYYY-MM` in the
 * call's zone.
 */
export type RelativeDateGroupType =
    | "future"
    | "today"
    | "yesterday"
    | "previous7Days"
    | "previous30Days"
    | (string & {});

export type GetRelativeDateGroupArgumentsType = NowOptionsType &
    TimeZoneOptionsType & {
        /** The date to group. */
        date: DateInputType;
    };
