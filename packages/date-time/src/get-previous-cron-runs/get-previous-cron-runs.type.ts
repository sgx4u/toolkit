import type { CronScheduleType } from "../types/cron.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    NowOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";

export type GetPreviousCronRunsArgumentsType = NowOptionsType &
    TimeZoneOptionsType & {
        /** A cron expression or a parsed schedule. */
        schedule: string | CronScheduleType;
        /** @defaultValue `1` */
        count?: number;
        /** The search stops here. A run at this instant is excluded. */
        startDate?: DateInputType;
    };
