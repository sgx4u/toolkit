import type {
    CalendarDateType,
    TimeRangeType,
    WeekdayType,
} from "./time.type.js";

/**
 * Weekly opening hours. A range whose end is not after its start continues
 * into the next day. `closures` removes a whole calendar day, including
 * the overnight part that starts that day.
 */
export type WeeklyScheduleType = {
    /** Opening ranges for each ISO weekday that is open. */
    hours: Partial<Record<WeekdayType, readonly TimeRangeType[]>>;
    /**
     * Whole calendar days that are closed, including an overnight range that
     * starts that day.
     *
     * @defaultValue No extra closures.
     */
    closures?: readonly CalendarDateType[];
};
