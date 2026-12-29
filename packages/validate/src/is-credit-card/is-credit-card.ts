import {
    digitsIgnoringSpaceAndHyphen,
    passesLuhn,
} from "../utils/checksum.util.js";

/**
 * Reports whether text is a payment-card number.
 *
 * Spaces and hyphens are ignored; any other non-digit gives `false`. The
 * digits must pass the Luhn check and an issuer length rule:
 *
 * - Visa starts with `4` and has length 13, 16, or 19.
 * - Mastercard is `51`–`55` or `2221`–`2720` and has length 16.
 * - American Express starts with `34` or `37` and has length 15.
 * - Discover starts with `6011`, `65`, or `644`–`649` and has length 16 through
 *   19.
 * - UnionPay starts with `62` and has length 16 through 19.
 * - Any other 13 through 19 digit Luhn number is accepted as a generic card.
 *
 * A known issuer with the wrong length gives `false`. Empty text gives
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isCreditCard("4242 4242 4242 4242") // true
 * isCreditCard("4242-4242-4242-4242") // true
 * isCreditCard("4242 4242 4242 4241") // false
 * @see {@link isLuhn} Checks the Luhn digit without the issuer length rules.
 * @see {@link getCreditCardBrand} Names the brand from the issuer prefix.
 * @see {@link isCardSecurityCode} Checks a card security code.
 * @see {@link isCardExpiry} Checks a card expiry date.
 */
export function isCreditCard(text: string): boolean {
    const digits = digitsIgnoringSpaceAndHyphen(text);
    if (digits === undefined) return false;
    if (!issuerLengthMatches(digits)) return false;

    return passesLuhn(digits);
}

/** Whether `digits` has the length required by its issuer range. */
function issuerLengthMatches(digits: string): boolean {
    const length = digits.length;
    if (length < 13 || length > 19) return false;
    if (digits.startsWith("34") || digits.startsWith("37")) {
        return length === 15;
    }

    if (digits.startsWith("4")) {
        return length === 13 || length === 16 || length === 19;
    }

    if (isMastercardRange(digits)) return length === 16;
    if (isDiscoverRange(digits)) return length >= 16;
    if (digits.startsWith("62")) return length >= 16 && length <= 19;

    return true;
}

/** Whether `digits` begins with a Mastercard issuer range. */
function isMastercardRange(digits: string): boolean {
    const firstTwo = Number(digits.slice(0, 2));
    if (firstTwo >= 51 && firstTwo <= 55) return true;

    const firstFour = Number(digits.slice(0, 4));

    return firstFour >= 2221 && firstFour <= 2720;
}

/**
 * Whether `digits` begins with a Discover issuer range.
 *
 * Numbers of these ranges are 16 to 19 digits long, by Discover Global
 * Network's "IIN Range Summary" of 2026, retrieved 2026-12-23:
 * https://www.discoverglobalnetwork.com/content/dam/discover/en_us/dgn/docs/IPP-VAR-Enabler-Compliance.pdf
 */
function isDiscoverRange(digits: string): boolean {
    if (digits.startsWith("6011") || digits.startsWith("65")) return true;

    const firstThree = Number(digits.slice(0, 3));

    return firstThree >= 644 && firstThree <= 649;
}
