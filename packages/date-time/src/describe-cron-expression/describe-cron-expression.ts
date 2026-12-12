import { describeCronSchedule, readCronSchedule } from "../utils/cron.util.js";
import { rangeError } from "../utils/error.util.js";
import type { DescribeCronExpressionArgumentsType } from "./describe-cron-expression.type.js";

/**
 * Describes a cron expression in English.
 *
 * @returns Text such as `At 09:00 AM, Monday through Friday`. An expression that does not parse, or an object that is not a parsed schedule, returns `undefined`.
 * @throws {@link RangeError} When `hourCycle` is unknown.
 * @throws {@link TypeError} When `schedule` is neither a string nor an object.
 * @example
 * describeCronExpression({ schedule: "0 9 * * 1-5" }); // "At 09:00 AM, Monday through Friday"
 */
export function describeCronExpression({
    schedule,
    hourCycle = "h12",
}: DescribeCronExpressionArgumentsType): string | undefined {
    if (hourCycle !== "h12" && hourCycle !== "h23") {
        throw rangeError({
            functionName: "describeCronExpression",
            argumentName: "hourCycle",
            requirement: `"h12" or "h23"`,
            value: hourCycle,
        });
    }

    const parsed = readCronSchedule({
        schedule,
        functionName: "describeCronExpression",
    });
    if (parsed === undefined) return undefined;

    return describeCronSchedule({ schedule: parsed, hourCycle });
}
