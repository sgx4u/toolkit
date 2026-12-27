import type { CronScheduleType } from "../types/cron.type.js";

/** How a cron description writes hours. */
export type DescribeCronExpressionOptionsType = {
    /**
     * How a clock time is written: `"h12"` with AM or PM, and `"h23"` from 00
     * through 23. A list or range of hours, such as `past hours 09 through 17`,
     * is from 00 through 23 with both.
     *
     * @defaultValue `"h12"`
     */
    hourCycle?: "h12" | "h23";
};

export type DescribeCronExpressionArgumentsType =
    DescribeCronExpressionOptionsType & {
        /** A cron expression or a parsed schedule. */
        schedule: string | CronScheduleType;
    };
