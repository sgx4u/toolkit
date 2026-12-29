import type { IdRuleType } from "../data/id-rule.type.js";
import { compactId, stripIdPrefix } from "./id-compact.util.js";

/**
 * Reports whether `text` passes any rule of `rules`.
 *
 * @example
 * matchesIdRules(undefined, "1") // false
 */
export function matchesIdRules(
    rules: readonly IdRuleType[] | undefined,
    text: string,
): boolean {
    return rules?.some((rule) => matchesIdRule(rule, text)) ?? false;
}

/** Reports whether `text` passes one rule. */
function matchesIdRule(
    { separators, prefixes, prepare, pattern, extra }: IdRuleType,
    text: string,
): boolean {
    const stripped = stripIdPrefix(compactId(text, separators), prefixes);
    const value = prepare === undefined ? stripped : prepare(stripped);

    return (
        !isZeroPlaceholder(value) &&
        pattern.test(value) &&
        (extra === undefined || extra(value))
    );
}

/**
 * Whether every digit of `value` is zero: a number of zeros only, or five or
 * more zeros among letters, as in `CHE000000000`. No issuer gives one out, and
 * several check digits pass it. A few zeros among letters can be a real code.
 */
function isZeroPlaceholder(value: string): boolean {
    const digits = value.replace(/\D+/g, "");

    return /^0+$/.test(digits) && (digits === value || digits.length >= 5);
}
