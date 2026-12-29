import { findClosestPassage } from "../utils/find-closest-passage.util.js";
import { findOccurrences } from "../utils/find-occurrences.util.js";
import { isInvisibleAt } from "../utils/invisible-characters.util.js";
import {
    clusterExpression,
    foldCase,
    foldLetterForms,
    isUnspacedWord,
    unspacedScripts,
} from "../utils/search-words.util.js";
import type {
    FindQuoteArgumentsType,
    QuoteRangeType,
} from "./find-quote.type.js";

/**
 * The longest quote, in code units of its comparison form, that is looked for
 * approximately, so that a long source stays fast.
 */
const approximateLimit = 2000;

/**
 * Two sides of a point that is inside a word, written with a line break at the
 * point.
 */
const insideWordExpression =
    /[\p{L}\p{N}]\p{M}*'?\n[\p{L}\p{M}\p{N}]|[\p{L}\p{N}]\p{M}*\n'[\p{L}\p{N}]/u;

/** The same for a point beside a separator of two digits, in every script. */
const insideNumberExpression =
    /\p{N}[.,:/\u00B7\u2044\u066B\u066C\uFF0C\uFF0E\uFF0F\uFF1A]\n\p{N}|\p{N}\n[.,:/\u00B7\u2044\u066B\u066C\uFF0C\uFF0E\uFF0F\uFF1A]\p{N}/u;

// A function, so that a bundle without `findQuote` drops the expression.
const signedNumberExpression = /* @__PURE__ */ createSignedNumberExpression();

/**
 * Two sides of a point that is inside a written character, written with a line
 * break at the point: before a mark or another character that only extends the
 * one before it (a half-width voiced mark, a tag of a flag), the Thai or Lao
 * vowel am, a skin tone or a joiner, or after a sign that joins the next
 * consonant or emoji. A variation selector only picks a look, so a match may
 * leave it out.
 */
const insideCharacterExpression =
    /\n(?![\uFE00-\uFE0F])[\p{M}\p{Grapheme_Extend}\p{Emoji_Modifier}\u200D\u0E33\u0EB3]|[\u17D2\u1039\u200D]\n/u;

/** Text in its comparison form, with the source span of each code unit. */
type FoldedTextType = {
    text: string;
    folded: string;
    starts: number[];
    ends: number[];
};

/**
 * Finds a quoted passage in a source text, to check or highlight a citation.
 *
 * The two texts are compared without case. Any run of white space equals one
 * space, so line breaks do not matter. Curly quotes equal the straight quotes
 * of their kind, guillemets, single ones too, equal `"`, `ʼ` equals `'`,
 * typographic dashes equal `-`, `…` equals `...`, and full-width letters and
 * digits equal ordinary ones. A ligature such as `ﬁ`, common in text copied
 * from a PDF, equals its letters. Soft hyphens, word joiners, zero-width
 * non-joiners, zero-width no-break spaces and zero-width joiners outside emoji
 * are skipped, and a zero-width space equals a space. White space around the
 * quote is left out, and so are quote marks around it when the source does not
 * have them. Everything else must be the same: words, accents and punctuation.
 * The quote matches whole words: where it begins or ends with a letter or a
 * digit, it does not stop inside a word or a number of the source, so `we can`
 * is not in `we cannot`. Digits joined by a point, a comma, a middle dot, a
 * colon or a slash are one number, such as `1.5`, `10:30` or `1/2`; a space
 * separates, so `1 000` is two. A sign or a decimal point at the start of a
 * word belongs to the number after it, also before a currency symbol: `5 mg` is
 * not in `-5 mg` or `.5 mg`, and is in `3-5 mg`. A long dash is no sign, so it
 * is in `—5 mg—`. Chinese, Japanese, Thai and
 * other scripts written without spaces need no such break. In every script the
 * match ends between written characters: not before a combining vowel or tone mark, and
 * not inside an emoji with a skin tone, one joined of several or a flag. The
 * result is the first place, as `{ start, end, similarity }` with the places in
 * the source, so `text.slice(start, end)` is the passage as the source writes
 * it. A quote that is not there, or an empty one, gives `undefined`. Nothing
 * throws and no input is mutated.
 *
 * With a `minimumSimilarity` below `1`, a quote that is not there as written
 * gives the closest passage that is at least that similar, as when a word was
 * changed or left out, or a letter was misread. The passage still begins and
 * ends between words and written characters. The highest similarity wins,
 * then the passage that starts first, and of those the shortest. A quote in
 * quote marks is looked for without them too, which wins a tie. An
 * approximate result does not prove the quote: the passage may say the
 * opposite, as `5 mg` and `50 mg` or `can` and `cannot` do. Show it as
 * approximate when `similarity` is below `1`.
 *
 * @decision A long dash before a number is not a minus sign, because it sets
 * words apart; a hyphen and an en dash there are.
 * @example
 * const text = "He said:\n“We ship  on Friday.”";
 * findQuote({ quote: '"we ship on friday."', text }) // { start: 9, end: 30, similarity: 1 }
 * findQuote({ quote: "we ship on Monday", text }) // undefined
 * findQuote({ quote: "we ship on Fri", text }) // undefined
 *
 * @example
 * findQuote({ quote: "take 5 mg daily", text: "Take 50 mg daily.", minimumSimilarity: 0.8 })
 * // { start: 0, end: 16, similarity: 0.9333333333333333 }
 */
export function findQuote({
    quote,
    text,
    minimumSimilarity = 1,
}: FindQuoteArgumentsType): QuoteRangeType | undefined {
    const source = foldText(text);
    const written = foldText(quote).folded.trim();
    // The source may not have the quote marks around the quote.
    const forms = /^(["']).*\1$/.test(written)
        ? [written, written.slice(1, -1).trim()]
        : [written];
    let found = findExactPassage(source, forms);
    if (!found && minimumSimilarity < 1) {
        found = findSimilarPassage(source, forms);
    }
    if (!found || !(found.similarity >= minimumSimilarity)) return undefined;

    return {
        start: source.starts[found.start] as number,
        end: source.ends[found.end - 1] as number,
        similarity: found.similarity,
    };
}

/** Writes `text` in its comparison form. */
function foldText(text: string): FoldedTextType {
    const units: string[] = [];
    const starts: number[] = [];
    const ends: number[] = [];
    for (const { 0: cluster, index } of text.matchAll(clusterExpression)) {
        const end = index + cluster.length;
        // An invisible character starts a cluster; its marks are still read.
        const visible = isInvisibleAt(text, index) ? cluster.slice(1) : cluster;
        for (const unit of foldCluster(visible).split("")) {
            if (unit === " " && units[units.length - 1] === " ") continue;
            units.push(unit);
            starts.push(index);
            ends.push(end);
        }
    }

    return { text, folded: units.join(""), starts, ends };
}

/** The first of `forms` that the source holds as written. */
function findExactPassage(
    source: FoldedTextType,
    forms: readonly string[],
): QuoteRangeType | undefined {
    for (const form of forms) {
        const start = findWholeWords(source, form);
        if (start !== -1) {
            return { start, end: start + form.length, similarity: 1 };
        }
    }

    return undefined;
}

/** The passage most similar to one of `forms`; the last form wins a tie. */
function findSimilarPassage(
    source: FoldedTextType,
    forms: readonly string[],
): QuoteRangeType | undefined {
    let best: QuoteRangeType | undefined;
    for (const form of forms) {
        const passage = findSimilarWords(source, form);
        if (passage && passage.similarity >= (best?.similarity ?? 0)) {
            best = passage;
        }
    }

    return best;
}

/**
 * The comparison form of one character with its marks. `foldLetterForms` has
 * already written the curly apostrophes as straight ones.
 */
function foldCluster(cluster: string): string {
    if (cluster.length === 1 && cluster >= " " && cluster <= "~") {
        return cluster.toLowerCase();
    }

    const plain = foldLetterForms(cluster)
        .replace(/[\s\u200B]/gu, " ")
        .replace(/[\u201A\u201B\u2032]/g, "'")
        .replace(/[\u201C-\u201F\u2033\u00AB\u00BB\u2039\u203A]/g, '"')
        .replace(/[\u2010-\u2015\u2212]/g, "-")
        .replace(/\u2026/g, "...");

    return foldCase(plain);
}

/** The first place of `wanted` that cuts no word, or `-1`. */
function findWholeWords(source: FoldedTextType, wanted: string): number {
    if (wanted === "") return -1;

    for (const index of findOccurrences(source.folded, wanted)) {
        const end = index + wanted.length;
        if (!cutsWord(source, index) && !cutsWord(source, end)) return index;
    }

    return -1;
}

/**
 * The passage of whole words closest to `wanted`, as places in the folded
 * text, unless `wanted` is empty or too long to be looked for.
 */
function findSimilarWords(
    source: FoldedTextType,
    wanted: string,
): QuoteRangeType | undefined {
    if (wanted === "" || wanted.length > approximateLimit) return undefined;

    const { folded, starts } = source;
    const canStart = new Uint8Array(folded.length + 1);
    const canEnd = new Uint8Array(folded.length + 1);
    for (let index = 0; index <= folded.length; index += 1) {
        // Inside what one character of the source folds to is no place.
        if (starts[index] === starts[index - 1]) continue;
        if (cutsWord(source, index)) continue;
        if (folded[index] !== " ") canStart[index] = 1;
        if (folded[index - 1] !== " ") canEnd[index] = 1;
    }

    const passage = findClosestPassage({
        pattern: wanted,
        text: folded,
        canStart,
        canEnd,
    });
    if (!passage) return undefined;
    const { start, end, distance } = passage;

    return {
        start,
        end,
        similarity: (wanted.length - distance) / wanted.length,
    };
}

/** Whether the point before `index` cuts a word, a number or a character. */
function cutsWord(
    { text, folded, starts }: FoldedTextType,
    index: number,
): boolean {
    // Most points of a text are between two plain letters; this is much faster.
    if (/[0-9a-z]{2}/.test(folded.slice(index - 1, index + 1))) return true;
    // Only a pair of flag indicators starts two code points at one place.
    const inFlag =
        starts[index] === starts[index - 1] &&
        /^\p{Regional_Indicator}/u.test(folded.slice(index, index + 2));
    if (inFlag) return true;
    // Enough for a character with its marks on each side.
    const left = folded.slice(Math.max(0, index - 8), index);
    const right = folded.slice(index, index + 8);
    const sides = `${left}\n${right}`;
    if (insideCharacterExpression.test(sides)) return true;
    if (insideNumberExpression.test(sides)) return true;
    const signed = signedNumberExpression.exec(sides);
    if (signed) {
        // A long dash sets words apart; it is no minus sign.
        const place = index - left.length + signed.index;
        if (!/[\u2014\u2015]/.test(text.charAt(starts[place]!))) return true;
    }
    if (!insideWordExpression.test(sides)) return false;

    const last = Array.from(left).pop()!;
    const first = String.fromCodePoint(right.codePointAt(0)!);

    return !isUnspacedWord(last) && !isUnspacedWord(first);
}

/**
 * Builds the expression of the two sides of a point that is inside a signed
 * number or one that starts at its decimal point, such as `-5` or `.5`,
 * written with a line break at the point. A sign or a point after a word or a
 * number is not a part of the number, as in `3-5` or `p.5`; a word of a
 * script written without spaces does not count.
 */
function createSignedNumberExpression(): RegExp {
    const word = `(?:(?!${unspacedScripts})\\p{L}|\\p{N})\\p{M}*`;
    const point = "[.\\uFF0E\\u066B]";
    const sign = "[-+\\u00B1\\u2213\\uFE63\\uFF0B\\uFF0D]";
    const signed = `(?<!${word}['"%\\u00B0\\u2030)\\]]?)${sign}(?:\\n\\p{Sc}?${point}?\\p{N}|\\p{Sc}\\n${point}?\\p{N})`;
    const pointed = `(?<!${word}|${point})${point}\\n\\p{N}`;

    return new RegExp(`${signed}|${pointed}`, "u");
}
