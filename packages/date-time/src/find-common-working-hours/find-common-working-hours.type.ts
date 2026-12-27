import type { DurationType } from "../types/duration.type.js";
import type { IntervalInputType } from "../types/interval.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";
import type { WeeklyScheduleType } from "../types/schedule.type.js";

/** One person whose weekly hours are read in their own time zone. */
export type CommonWorkingHoursParticipantType = {
    /**
     * IANA time zone or fixed offset the schedule is read in.
     */
    timeZone: string;
    /** Weekly hours and optional closures, as `isOpenAt` takes them. */
    schedule: WeeklyScheduleType;
};

export type FindCommonWorkingHoursArgumentsType = TimeZoneOptionsType & {
    /** The people who must all be at work. */
    participants: readonly CommonWorkingHoursParticipantType[];
    /** The window the common hours must lie inside. */
    within: IntervalInputType;
    /**
     * Drop a common stretch shorter than this duration, measured from the
     * start of the stretch.
     */
    shortest?: DurationType;
};
