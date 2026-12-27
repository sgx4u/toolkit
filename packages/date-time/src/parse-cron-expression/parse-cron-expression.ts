import type { CronScheduleType } from "../types/cron.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { parseCronText } from "../utils/cron.util.js";
import type { ParseCronExpressionArgumentsType } from "./parse-cron-expression.type.js";

/**
 * Parses a cron expression into a schedule.
 *
 * The call takes the expression itself or one arguments object. Five fields
 * are minute, hour, day of the month, month, and day of the week. A sixth
 * leading field is seconds. `?`, lists, ranges, steps, month and weekday
 * names, `L`, `L-n`, `W`, `LW`, `#`, and `nL` are accepted. Sunday is `0`,
 * `7` or `sun`, and a range may end on it, as in `fri-sun`. A list of last
 * days, such as `L,L-2`, keeps every offset. Numbers are plain digits, so
 * `0x5`, `1e1`, and `+5` give `undefined`. A step after a single number, as
 * in `5/15`, runs from that number to the end of the field. `@yearly`,
 * `@annually`, `@monthly`, `@weekly`, `@daily`, `@midnight`, and `@hourly`
 * are nicknames that work with every `seconds` mode. `@reboot` does not
 * parse. A list of nearest weekdays, as in `1W,15W`, is not supported. When
 * the day of the month and the day of the week are both given, a day matches
 * when either does. As in cron, a day field that starts with `*`, such as a
 * step over `*`, is the exception: a day must then match both fields, and the
 * schedule has `matchesBothDayFields`. So `0 0 1-31/2 * 1` runs on odd days
 * and on Mondays, and the same with `*` in place of `1-31` runs on odd days
 * that are Mondays.
 * With `"required"`, a five-field expression gives `undefined`. With
 * `"none"`, a six-field expression gives `undefined`.
 * Text that is not a cron expression gives `undefined`. Nothing throws and
 * no input is mutated.
 *
 * @returns The schedule, or `undefined` when the text is not a cron
 * expression or `seconds` is not a known mode.
 * @example
 * parseCronExpression("0 9 * * 1-5")?.hours // [9]
 * parseCronExpression({ expression: "@daily" })?.hours // [0]
 * parseCronExpression({
 *   expression: "0 9 * * 1-5",
 *   seconds: "required",
 * }) // undefined
 * parseCronExpression("5/15 * * * *")?.minutes // [5, 20, 35, 50]
 * parseCronExpression("0 0 L,L-2 * *")?.lastDayOffsets // [0, 2]
 * parseCronExpression("@reboot") // undefined
 * @see {@link isValidCronExpression} Reports whether text is a cron expression.
 * @see {@link describeCronExpression} Describes a schedule in English.
 * @see {@link doesCronMatch} Reports whether a schedule fires at a date.
 * @see {@link getNextCronRuns} Returns the next times a cron schedule fires.
 * @see {@link getPreviousCronRuns} Returns earlier times a cron schedule fired, newest first.
 */
export function parseCronExpression(
    input: string | ParseCronExpressionArgumentsType,
): CronScheduleType | undefined {
    const { expression, seconds }: ParseCronExpressionArgumentsType =
        isArgumentsObject(input) ? input : { expression: input };

    return parseCronText({ expression, seconds });
}
