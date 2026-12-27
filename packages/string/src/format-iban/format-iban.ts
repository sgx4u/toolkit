/**
 * Groups the letters and digits in the text into fours.
 *
 * Every character other than an ASCII letter or digit is removed, then the
 * rest is uppercased. The checksum is not checked. A value with no such
 * letter or digit gives `undefined`. Nothing throws and no input is mutated.
 *
 * @example
 * formatIban("GB82WEST12345698765432") // "GB82 WEST 1234 5698 7654 32"
 * formatIban("gb82 west 1234 5698 7654 32") // "GB82 WEST 1234 5698 7654 32"
 * formatIban("") // undefined
 * @see {@link formatCreditCardNumber} Groups a card number as it is printed.
 * @see {@link getFormattedCaret} Keeps the caret in place while formatting.
 */
export function formatIban(text: string): string | undefined {
    const compact = text.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    if (compact === "") return undefined;

    return compact.replace(/.{4}(?=.)/g, "$& ");
}
