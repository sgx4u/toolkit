import type { DateInputType } from "../types/date-input.type.js";
import type { CronScheduleType } from "../types/cron.type.js";

export type DoesCronMatchArgumentsType = {
    /** A cron expression or a parsed schedule. */
    schedule: string | CronScheduleType;
    /** The instant to test. */
    date: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset
     * (`+05:30`, `+0530`, or `+05`).
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
