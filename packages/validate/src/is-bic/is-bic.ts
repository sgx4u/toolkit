/**
 * Reports whether text is a BIC, also called a SWIFT code.
 *
 * The form is 8 or 11 characters: four bank letters, two country letters,
 * two location characters that are letters or digits, and an optional
 * three-character branch. Matching is case-insensitive. Spaces are rejected.
 * Empty text and any other shape give `false`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * isBic("DEUTDEFF") // true
 * isBic("DEUTDEFF500") // true
 * isBic("deutdeff") // true
 * isBic("DEUT") // false
 * @see {@link isIban} Checks an international bank account number.
 * @see {@link isBankCode} Checks a national bank code.
 */
export function isBic(text: string): boolean {
    return /^[A-Z]{6}[\dA-Z]{2}(?:[\dA-Z]{3})?$/i.test(text);
}
