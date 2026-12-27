import type { CronScheduleType } from "../types/cron.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type GetNextCronRunsArgumentsType = {
    /** A cron expression or a parsed schedule. */
    schedule: string | CronScheduleType;
    /**
     * How many runs to return, from 1 through 1000.
     *
     * @defaultValue `1`
     */
    count?: number;
    /**
     * The search stops at this instant. A run at `endDate` is excluded.
     */
    endDate?: DateInputType;
    /**
     * The instant to use instead of the current time. A run at this instant
     * is included.
     *
     * @defaultValue `Date.now()`, read on each call.
     */
    now?: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset
     * (`+05:30`, `+0530`, or `+05`).
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
