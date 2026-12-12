import type { CronScheduleType } from "../types/cron.type.js";
import { parseCronText } from "../utils/cron.util.js";
import type { ParseCronExpressionArgumentsType } from "./parse-cron-expression.type.js";

/**
 * Parses a cron expression.
 *
 * Five fields are minute, hour, day of month, month, and day of week.
 * A sixth leading field is seconds. `?`, lists, ranges, steps, month and
 * weekday names, `L`, `L-n`, `W`, `LW`, `#`, and `nL` are accepted. Numbers
 * are plain digits. A step after a single number, as in `5/15`, runs from
 * that number to the end of the field. `@yearly`, `@annually`, `@monthly`,
 * `@weekly`, `@daily`, `@midnight`, and `@hourly` are nicknames that work
 * with every `seconds` mode. `@reboot` does not parse.
 *
 * @returns The schedule, or `undefined` when the text is not a cron expression.
 * @throws {@link TypeError} When `expression` is not a string.
 * @throws {@link RangeError} When `seconds` is not a known mode.
 * @example
 * parseCronExpression({ expression: "0 9 * * 1-5" })?.hours; // [9]
 */
export function parseCronExpression({
    expression,
    seconds,
}: ParseCronExpressionArgumentsType): CronScheduleType | undefined {
    return parseCronText({
        expression,
        seconds,
        functionName: "parseCronExpression",
    });
}
