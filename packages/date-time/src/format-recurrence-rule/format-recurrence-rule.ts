import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import {
    formatRecurrenceText,
    readRecurrenceRule,
} from "../utils/recurrence.util.js";

/**
 * Writes a recurrence rule as RFC 5545 text.
 *
 * RFC 5545 text has no milliseconds, so the ones of `start` and of the extra
 * and excluded dates are dropped. A date whose year in its zone is outside
 * 0000 through 9999 cannot be written.
 *
 * @returns The text, or `undefined` when `rule` does not follow RFC 5545 or a
 * date is outside years 0000 through 9999.
 * @throws {@link TypeError} When `rule` is not an object.
 * @throws {@link RangeError} When the rule's `timeZone` is not usable.
 * @example
 * formatRecurrenceRule({ start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" })?.includes("FREQ=DAILY"); // true
 */
export function formatRecurrenceRule(
    rule: RecurrenceRuleType,
): string | undefined {
    const valid = readRecurrenceRule({
        rule,
        functionName: "formatRecurrenceRule",
    });

    return valid === undefined ? undefined : formatRecurrenceText(valid);
}
