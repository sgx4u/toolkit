import { parseCronText } from "../utils/cron.util.js";
import type { IsValidCronExpressionArgumentsType } from "./is-valid-cron-expression.type.js";

/**
 * Reports whether text is a cron expression.
 *
 * @throws {@link TypeError} When `expression` is not a string.
 * @throws {@link RangeError} When `seconds` is not a known mode.
 * @example
 * isValidCronExpression({ expression: "@daily" }); // true
 */
export function isValidCronExpression({
    expression,
    seconds,
}: IsValidCronExpressionArgumentsType): boolean {
    return (
        parseCronText({
            expression,
            seconds,
            functionName: "isValidCronExpression",
        }) !== undefined
    );
}
