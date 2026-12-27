import { isArgumentsObject } from "../utils/arguments.util.js";
import { parseCronText } from "../utils/cron.util.js";
import type { IsValidCronExpressionArgumentsType } from "./is-valid-cron-expression.type.js";

/**
 * Reports whether text is a cron expression.
 *
 * The call takes the expression itself or one arguments object. The text is
 * valid when it parses with the same rules as `parseCronExpression`.
 * `@yearly`, `@annually`, `@monthly`, `@weekly`, `@daily`, `@midnight`, and
 * `@hourly` are valid with every `seconds` mode, including `"none"`.
 * `@reboot`, an empty string, and any other text that does not parse give
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isValidCronExpression("@daily") // true
 * isValidCronExpression({ expression: "@daily", seconds: "none" }) // true
 * isValidCronExpression("@reboot") // false
 * isValidCronExpression({
 *   expression: "0 9 * * 1-5",
 *   seconds: "required",
 * }) // false
 * isValidCronExpression({
 *   expression: "0 0 9 * * *",
 *   seconds: "required",
 * }) // true
 * @see {@link parseCronExpression} Returns the schedule this function tests.
 * @see {@link getNextCronRuns} Lists the next times a schedule fires.
 * @see {@link getPreviousCronRuns} Lists earlier times a schedule fired.
 */
export function isValidCronExpression(
    input: string | IsValidCronExpressionArgumentsType,
): boolean {
    const { expression, seconds }: IsValidCronExpressionArgumentsType =
        isArgumentsObject(input) ? input : { expression: input };

    return parseCronText({ expression, seconds }) !== undefined;
}
