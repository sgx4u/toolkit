import type { CronScheduleType } from "../types/cron.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { describeCronSchedule, readCronSchedule } from "../utils/cron.util.js";
import type { DescribeCronExpressionArgumentsType } from "./describe-cron-expression.type.js";

/**
 * Describes a cron expression in English.
 *
 * The call takes the schedule itself or one arguments object. Every field is
 * written: seconds, minutes, hours, the day of the month with `L`, `L-n`,
 * `W`, and `LW`, the month, and the day of the week with `#` and `nL`. Two
 * schedules that fire at different times read differently. When both the day
 * of the month and the day of the week are restricted, either one is enough,
 * and the text joins them with `or`. When a day field starts with `*`, both
 * must match, and the text joins them with `only when also`. A schedule that
 * fires only at one time has the time first, as in `At 09:00 AM`, with
 * seconds when they are not zero. Values that repeat evenly from zero read as
 * `Every 15 minutes`, a run of three or more as `Monday through Wednesday`,
 * and a run of two as `Monday and Tuesday`. A day of the month reads as `on
 * the 29th`, and `L-1` as `the second-to-last day of the month`. Text that
 * does not parse, including an empty string, gives `undefined`, and so does
 * an object that is not a parsed schedule. A parsed schedule is described the
 * same way as its expression. Nothing throws and no input is mutated.
 *
 * @returns Text such as `At 09:00 AM, Monday through Friday`, or `undefined`
 * when the schedule cannot be used.
 * @example
 * describeCronExpression("0 9 * * 1-5") // "At 09:00 AM, Monday through Friday"
 * describeCronExpression({
 *   schedule: "0 9 * * 1-5",
 *   hourCycle: "h23",
 * }) // "At 09:00, Monday through Friday"
 * describeCronExpression("0 0 29 2 *") // "At 12:00 AM, on the 29th, in February"
 * describeCronExpression("0 0 * * 0") // "At 12:00 AM, Sunday"
 * describeCronExpression("0/15 9-17 * * 1-5") // "Every 15 minutes past hours 09 through 17, Monday through Friday"
 * describeCronExpression("0 9 1 * 1") // "At 09:00 AM, on the 1st or on Monday"
 * describeCronExpression("0 9 L,L-2 * *") // "At 09:00 AM, on the last day of the month and on the third-to-last day of the month"
 * @see {@link parseCronExpression} Returns the schedule this function describes.
 * @see {@link doesCronMatch} Tests one instant against a schedule.
 * @see {@link getNextCronRuns} Lists the next times a schedule fires.
 */
export function describeCronExpression(
    input: string | CronScheduleType | DescribeCronExpressionArgumentsType,
): string | undefined {
    const { schedule, hourCycle = "h12" }: DescribeCronExpressionArgumentsType =
        isArgumentsObject(input) && "schedule" in input
            ? input
            : { schedule: input };

    const parsed = readCronSchedule({ schedule });
    if (parsed === undefined) return undefined;

    return describeCronSchedule({ schedule: parsed, hourCycle });
}
