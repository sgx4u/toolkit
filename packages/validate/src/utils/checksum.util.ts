import { stripSpacesAndHyphens } from "./space.util.js";
import { weightedSum } from "./weighted-sum.util.js";

/**
 * Reports whether `digits` satisfies the Luhn check.
 *
 * @example
 * passesLuhn("79927398713") // true
 */
export function passesLuhn(digits: string): boolean {
    let sum = 0;
    let alternate = false;
    for (let index = digits.length - 1; index >= 0; index -= 1) {
        let digit = digits.charCodeAt(index) - 48;
        if (alternate) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }

        sum += digit;
        alternate = !alternate;
    }

    return sum % 10 === 0;
}

/**
 * Reports whether `digits` satisfies the GTIN check used by EAN and ISBN-13.
 *
 * From the right, the digit beside the check digit has weight 3, then the
 * weights alternate. The check digit has weight 1.
 *
 * @example
 * passesGtin("4006381333931") // true
 */
export function passesGtin(digits: string): boolean {
    return (
        weightedSum(digits, { weights: [1, 3], modulus: 10, reverse: true }) ===
        0
    );
}

/**
 * Reports whether an ISBN-10 or an ISSN satisfies its check: from the right,
 * the characters have the weights 1, 2, 3 and so on. A last `X` is 10.
 *
 * @example
 * passesWeightedMod11("0306406152") // true
 */
export function passesWeightedMod11(text: string): boolean {
    const sum = weightedSum(text.toUpperCase(), {
        weights: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        modulus: 11,
        alphabet: "0123456789X",
        reverse: true,
    });

    return sum === 0;
}

/**
 * ISO 7064 Mod 97-10 remainder used by IBAN. Letters are read as
 * `expandLetters` writes them.
 *
 * @example
 * mod97("WEST12345698765432GB82") // 1
 */
export function mod97(text: string): number {
    let remainder = 0;
    for (const digit of expandLetters(text)) {
        remainder = (remainder * 10 + Number(digit)) % 97;
    }

    return remainder;
}

/**
 * Writes each uppercase letter as two digits, `A` as 10 through `Z` as 35.
 *
 * @example
 * expandLetters("US0") // "30280"
 */
export function expandLetters(text: string): string {
    return text.replace(/[A-Z]/g, (letter) =>
        String(Number.parseInt(letter, 36)),
    );
}

/**
 * Removes spaces and hyphens when every other character is an ASCII digit.
 * The result is `undefined` when none remain or another character is present.
 *
 * @example
 * digitsIgnoringSpaceAndHyphen("4242-4242") // "42424242"
 */
export function digitsIgnoringSpaceAndHyphen(text: string): string | undefined {
    const digits = stripSpacesAndHyphens(text);

    return /^\d+$/.test(digits) ? digits : undefined;
}
