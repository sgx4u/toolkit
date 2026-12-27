/**
 * Groups the digits in the text as the card prints them.
 *
 * Every character other than `0` to `9` is dropped. A 15-digit number that
 * starts with `34` or `37` is grouped 4-6-5, and a 14-digit number that starts
 * with `30`, `36` or `38` is grouped 4-6-4. Every other number is grouped in
 * fours. A value with no digits or more than 19 digits gives `undefined`. The
 * check digit is not verified. Nothing throws and no input is mutated.
 *
 * @example
 * formatCreditCardNumber("4242424242424242") // "4242 4242 4242 4242"
 * formatCreditCardNumber("378282246310005") // "3782 822463 10005"
 * formatCreditCardNumber("no") // undefined
 * @see {@link formatIban} Groups an IBAN into fours.
 * @see {@link getFormattedCaret} Keeps the caret in place while formatting.
 */
export function formatCreditCardNumber(text: string): string | undefined {
    const digits = text.replace(/\D/g, "");
    if (digits.length === 0 || digits.length > 19) return undefined;

    // 34 and 37 with 15 digits, or 30, 36 and 38 with 14.
    const isInThreeGroups = /^3(?:[47]\d|[068])\d{12}$/.test(digits);

    return isInThreeGroups
        ? digits.replace(/^(.{4})(.{6})/, "$1 $2 ")
        : digits.replace(/.{4}(?=.)/g, "$& ");
}
