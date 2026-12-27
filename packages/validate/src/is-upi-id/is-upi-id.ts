/**
 * Reports whether text has the shape of a UPI ID, `name@handle`.
 *
 * The name is 2 to 256 ASCII letters, digits, dots, hyphens or underscores,
 * and the handle is 2 to 64 ASCII letters, so an email address, whose domain
 * holds a dot, gives `false`. This is a shape check only: it does not show
 * that the handle belongs to a bank or that the ID exists. The text is tested
 * as given, without trimming. Nothing throws and no input is mutated.
 *
 * @example
 * isUpiId("sample.user@oksbi") // true
 * isUpiId("user@gmail.com") // false
 * @see {@link isBankCode} Checks a national bank code, such as an IFSC.
 */
export function isUpiId(text: string): boolean {
    return /^[A-Za-z0-9._-]{2,256}@[A-Za-z]{2,64}$/.test(text);
}
