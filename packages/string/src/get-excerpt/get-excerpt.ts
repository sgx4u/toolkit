import { readTextArguments } from "../utils/arguments.util.js";
import { toCount } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import { isBreakingSpace } from "../utils/whitespace.util.js";
import type { GetExcerptArgumentsType } from "./get-excerpt.type.js";

/**
 * Shortens `text` at the end and appends an omission.
 *
 * The call takes the bare text or one arguments object. Length is counted in
 * graphemes. The default maximum is 140 and the default omission is `…`. When
 * `breakOnWord` is true and the cut would land inside a word, the cut moves
 * back to the previous whitespace; a no-break space does not part words, as in
 * `wrapText`. A value that already fits is returned unchanged, with no
 * omission. `NaN` and a negative length are `0`, and a fraction is cut to a
 * whole number. Nothing throws and no input is mutated.
 *
 * @example
 * getExcerpt("Hi") // "Hi"
 * getExcerpt({ text: "The quick brown fox", maximumLength: 12 }) // "The quick…"
 * getExcerpt({ text: "hello world", maximumLength: 8 }) // "hello…"
 * @see {@link truncate} Shortens text to a unit length.
 */
export function getExcerpt(input: string | GetExcerptArgumentsType): string {
    const {
        text,
        maximumLength = 140,
        breakOnWord = true,
        omission = "\u2026",
    } = readTextArguments<GetExcerptArgumentsType>(input);

    const limit = toCount(maximumLength);
    const units = splitIntoUnits(text, "grapheme", limit + 1);
    if (units.length <= limit) return text;

    const omissionUnits = splitIntoUnits(omission);
    const budget = limit - omissionUnits.length;
    if (budget <= 0) return omissionUnits.slice(0, limit).join("");

    const cut = units.slice(0, budget).join("");
    if (!breakOnWord) return cut + omission;

    const endsInsideWord =
        !isBreakingSpace(units[budget]!) && !isBreakingSpace(cut.slice(-1));
    if (!endsInsideWord) return trimEndWhitespace(cut) + omission;

    // A first word longer than the limit is cut.
    return (retreatToWord(cut) || cut) + omission;
}

/** Moves `cut` back to the previous whitespace and trims the end. */
function retreatToWord(cut: string): string {
    let wordStart = cut.length;
    while (wordStart > 0 && !isBreakingSpace(cut.charAt(wordStart - 1))) {
        wordStart -= 1;
    }

    return trimEndWhitespace(cut.slice(0, wordStart));
}

/** Drops trailing whitespace without a backtracking regular expression. */
function trimEndWhitespace(text: string): string {
    let end = text.length;
    while (end > 0 && isBreakingSpace(text.charAt(end - 1))) {
        end -= 1;
    }

    return text.slice(0, end);
}
