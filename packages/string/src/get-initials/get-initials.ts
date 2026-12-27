import { readTextArguments } from "../utils/arguments.util.js";
import { toCount } from "../utils/count.util.js";
import { readLocale, toUpperCaseIn } from "../utils/locale.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetInitialsArgumentsType } from "./get-initials.type.js";

const dashExpression = /^\p{Pd}$/u;
const punctuationExpression = /^\p{P}$/u;

/**
 * Returns the initials of a name: the upper-cased first grapheme of each of
 * the first `maximumLength` words.
 *
 * The call takes the text itself or one arguments object. Words are split on
 * whitespace and dashes only, so `McDonald` and `O'Brien` give one initial
 * each; punctuation that opens a word, such as a quote or a bracket, is
 * skipped. The default keeps two words. Upper-casing comes after that limit and
 * can turn one letter into two, as `ß` into `SS`. An empty string returns `""`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * getInitials("Mary Jane Watson") // "MJ"
 * getInitials({ text: "Mary Jane Watson", maximumLength: 3 }) // "MJW"
 * getInitials({ text: "istanbul", locale: "tr" }) // "İ"
 * @see {@link splitWords} Splits text on case and punctuation boundaries.
 * @see {@link capitalize} Upper-cases the first grapheme of a string.
 */
export function getInitials(input: string | GetInitialsArgumentsType): string {
    const {
        text,
        maximumLength = 2,
        locale,
    } = readTextArguments<GetInitialsArgumentsType>(input);
    const limit = toCount(maximumLength);
    const initials: string[] = [];
    let isWordOpen = false;
    for (const grapheme of splitIntoUnits(text)) {
        if (initials.length >= limit) break;
        if (isNameSeparator(grapheme)) {
            isWordOpen = false;
        } else if (!isWordOpen && !punctuationExpression.test(grapheme)) {
            initials.push(grapheme);
            isWordOpen = true;
        }
    }

    return toUpperCaseIn(initials.join(""), readLocale(locale));
}

/** Whether the grapheme separates name parts. */
function isNameSeparator(grapheme: string): boolean {
    return grapheme.trim() === "" || dashExpression.test(grapheme);
}
