import { readTextArguments } from "../utils/arguments.util.js";
import type { IsCardExpiryArgumentsType } from "./is-card-expiry.type.js";

/**
 * Reports whether text is a card expiry date that has not passed.
 *
 * The call takes the text itself or one arguments object. The accepted forms
 * are `MM/YY`, `MM/YYYY`, `M/YY` and `M/YYYY`, with optional spaces around `/`,
 * or with `-` instead of `/`. Compact `MMYY` and every other shape give
 * `false`. A two-digit year means 20YY. The card is valid through the last day
 * of its month, compared with the year and month of `now` in local time. A year
 * more than 20 years after `now`'s year gives `false`, the limit major
 * processors use. Empty text and an invalid `now` give `false`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * isCardExpiry({ text: "12/28", now: new Date(2026, 11, 22) }) // true
 * isCardExpiry({ text: "1/28", now: new Date(2026, 11, 22) }) // true
 * isCardExpiry({ text: "12 / 2028", now: new Date(2026, 11, 22) }) // true
 * isCardExpiry({ text: "11-26", now: new Date(2026, 11, 22) }) // false
 * isCardExpiry("13/28") // false
 * @see {@link isCreditCard} Checks the card number, not the expiry.
 * @see {@link isCardSecurityCode} Checks a card security code.
 */
export function isCardExpiry(
    input: string | IsCardExpiryArgumentsType,
): boolean {
    const { text, now = new Date() } =
        readTextArguments<IsCardExpiryArgumentsType>(input);
    const parts = /^(\d{1,2}) *[/-] *(\d{4}|\d{2})$/.exec(text);
    if (parts === null) return false;

    const month = Number(parts[1]);
    const year = Number(parts[2]) + (parts[2]!.length === 2 ? 2000 : 0);
    if (month < 1 || month > 12) return false;

    const nowYear = now.getFullYear();
    const monthsLeft = (year - nowYear) * 12 + month - (now.getMonth() + 1);

    return monthsLeft >= 0 && year <= nowYear + 20;
}
