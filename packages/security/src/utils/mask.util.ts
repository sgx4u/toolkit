import { splitGraphemes } from "@sgx4u/string";
import { toCount } from "./count.util.js";
import { readTextArguments } from "./text-arguments.util.js";

/**
 * Reads a mask character and keeps its first grapheme.
 *
 * An omitted or empty value is `"*"`.
 *
 * @example
 * readMaskGrapheme("#x") // "#"
 */
export function readMaskGrapheme(maskCharacter: string | undefined): string {
    return splitGraphemes(maskCharacter || "*")[0]!;
}

/** The arguments of `maskDigits`. */
type MaskDigitsArgumentsType = {
    text: string;
    maskCharacter?: string;
    unmaskedEndLength?: number;
};

/**
 * Masks every digit except the last `unmaskedEndLength`, 4 by default, and
 * keeps every other character. All digits are masked when there are no more
 * than that, and text without a digit gives `undefined`.
 *
 * @example
 * maskDigits({ text: "55-0147", unmaskedEndLength: 2 }) // "**-**47"
 */
export function maskDigits(
    input: string | MaskDigitsArgumentsType,
): string | undefined {
    const {
        text,
        maskCharacter,
        unmaskedEndLength = 4,
    } = readTextArguments<MaskDigitsArgumentsType>(input);
    const mask = readMaskGrapheme(maskCharacter);
    const visibleCount = toCount(unmaskedEndLength);
    const graphemes = splitGraphemes(text);
    const digitCount = graphemes.filter(startsWithDigit).length;
    if (digitCount === 0) return undefined;

    // A visible part as long as the value would show all of it.
    const maskedCount =
        digitCount > visibleCount ? digitCount - visibleCount : digitCount;
    let digitsRead = 0;

    return graphemes
        .map((grapheme) => {
            if (!startsWithDigit(grapheme)) return grapheme;
            digitsRead += 1;

            return digitsRead > maskedCount ? grapheme : mask;
        })
        .join("");
}

/** Whether a grapheme starts with a digit, even when a mark follows it. */
function startsWithDigit(grapheme: string): boolean {
    return /^\p{Nd}/u.test(grapheme);
}
