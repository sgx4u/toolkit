import { toCount } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetFormattedCaretArgumentsType } from "./get-formatted-caret.type.js";

const letterOrDigitExpression = /^[\p{L}\p{Nd}]/u;

/**
 * Gives the caret position in a formatted text that matches the caret in the
 * text as typed, so an input that formats while a person types does not send
 * the caret to the end.
 *
 * The position is right after as many kept characters of `formatted` as stand
 * before `caret` in `text`, and before any separator that follows them, so
 * Backspace there removes a kept character. It is `0` when no kept character
 * stands before the caret. A caret at the end of `text` stays at the end, and
 * so does one whose kept characters `formatted` does not all hold. The
 * position is in code units and never inside a grapheme.
 *
 * The count is right only when `isKept` accepts what the formatter keeps of
 * the typed text and nothing that it adds or drops. A formatter that takes
 * digits only needs an `isKept` that accepts digits only, and one that adds
 * digits of its own, such as the `91` of `+91`, puts the caret too far to the
 * left. Nothing throws and no input is mutated.
 *
 * @returns A code-unit index into `formatted`, ready for `setSelectionRange`.
 *
 * @example
 * getFormattedCaret({ text: "12345", caret: 2, formatted: "123-45" }) // 2
 * getFormattedCaret({ text: "12345", caret: 3, formatted: "123-45" }) // 3
 * getFormattedCaret({ text: "12345", caret: 4, formatted: "123-45" }) // 5
 * getFormattedCaret({ text: "1a2", caret: 2, formatted: "12", isKept: (character) => /\d/.test(character) }) // 1
 * @see {@link formatWithPattern} Puts text into a shape while it is typed.
 * @see {@link formatCreditCardNumber} Groups a card number.
 * @see {@link formatIban} Groups an IBAN.
 */
export function getFormattedCaret({
    text,
    caret,
    formatted,
    isKept = isLetterOrDigit,
}: GetFormattedCaretArgumentsType): number {
    const position = toCount(caret);
    if (position >= text.length) return formatted.length;

    let count = 0;
    let end = 0;
    for (const grapheme of splitIntoUnits(text)) {
        end += grapheme.length;
        if (end > position) break;

        if (isKept(grapheme)) count += 1;
    }

    return findPosition({ formatted, count, isKept });
}

/** Whether the grapheme starts with a letter or a digit. */
function isLetterOrDigit(character: string): boolean {
    return letterOrDigitExpression.test(character);
}

/**
 * The index right after the `count`th kept grapheme of `formatted`, or its
 * end when it holds fewer.
 */
function findPosition({
    formatted,
    count,
    isKept,
}: {
    formatted: string;
    count: number;
    isKept: (character: string) => boolean;
}): number {
    if (count === 0) return 0;

    let found = 0;
    let end = 0;
    for (const grapheme of splitIntoUnits(formatted)) {
        end += grapheme.length;
        if (!isKept(grapheme)) continue;

        found += 1;
        if (found === count) return end;
    }

    return formatted.length;
}
