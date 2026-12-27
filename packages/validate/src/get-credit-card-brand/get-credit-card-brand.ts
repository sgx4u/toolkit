import { cardIinRanges } from "../data/card-iin-ranges.data.js";
import { digitsIgnoringSpaceAndHyphen } from "../utils/checksum.util.js";
import type { CreditCardBrandType } from "./get-credit-card-brand.type.js";

/**
 * Names the brand of a payment-card number, including while it is typed.
 *
 * Spaces and hyphens are ignored, as `isCreditCard` ignores them. Any
 * other non-digit, empty text and a prefix that no known brand can own
 * give `undefined`. When several brands still match, the brand whose
 * completed prefix is strictly longer than every other match wins, so
 * `6011` is Discover rather than RuPay and `401178` is Elo rather than
 * Visa. A tie, such as `65` (Discover and RuPay) or `4` before an Elo
 * prefix is ruled out, gives `undefined`. Wikipedia's table of issuer
 * prefixes lists `65` for both Discover and RuPay, so those digits alone do
 * not tell the two apart. The check does not test Luhn
 * or the full length; `isCreditCard` does that. Nothing throws and no
 * input is mutated.
 *
 * @returns The brand, or `undefined` when it is not yet unique.
 *
 * @example
 * getCreditCardBrand("4") // undefined
 * getCreditCardBrand("42") // "visa"
 * getCreditCardBrand("51") // "mastercard"
 * getCreditCardBrand("34") // "american-express"
 * getCreditCardBrand("65") // undefined
 * @see {@link isCreditCard} Checks Luhn and the issuer length rules.
 * @see {@link isCardSecurityCode} Checks a card security code for a brand.
 */
export function getCreditCardBrand(
    text: string,
): CreditCardBrandType | undefined {
    const digits = digitsIgnoringSpaceAndHyphen(text);
    if (digits === undefined) return undefined;

    const matches = cardIinRanges.filter(({ start, end }) =>
        canFallInRange(digits, start, end),
    );
    const completedWidths = matches
        .map(({ start }) => start.length)
        .filter((width) => width <= digits.length);
    const width = Math.max(0, ...completedWidths);
    const brand = matches.find(
        ({ start }) => width === 0 || start.length === width,
    )?.brand;
    const hasRival = matches.some(
        (match) => match.brand !== brand && match.start.length >= width,
    );

    return hasRival ? undefined : brand;
}

/**
 * Whether `digits` start with a prefix from `start` to `end`, or still can
 * when more digits follow.
 */
function canFallInRange(digits: string, start: string, end: string): boolean {
    const head = digits.slice(0, start.length);

    return (
        head.padEnd(start.length, "9") >= start &&
        head.padEnd(start.length, "0") <= end
    );
}
