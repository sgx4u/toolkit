import type { CronScheduleType } from "../types/cron.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type GetPreviousCronRunsArgumentsType = {
    /** A cron expression or a parsed schedule. */
    schedule: string | CronScheduleType;
    /**
     * How many runs to return, from 1 through 1000.
     *
     * @defaultValue `1`
     */
    count?: number;
    /**
     * The search stops here. A run at this instant is excluded, so
     * `startDate` is exclusive.
     */
    startDate?: DateInputType;
    /**
     * The instant to use instead of the current time.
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
