import { removeDiacritics } from "@sgx4u/string";
import { englishProfanity } from "../data/profanity.data.js";
import { readTextArguments } from "../utils/arguments.util.js";
import { foldText } from "../utils/folding.util.js";
import {
    hasDotlessI,
    readLanguage,
    readLocale,
    toLowerCaseOf,
} from "../utils/locale.util.js";
import type {
    FindProfanityArgumentsType,
    ProfanityMatchType,
} from "./find-profanity.type.js";

/** The listed words, by the word with each run of a letter cut to one. */
type WordIndexType = Map<string, string[]>;

/** What one call looks for. */
type SearchType = {
    /** The language of the text. */
    language: string;
    /** The caller's words, then the built-in list. */
    indexes: readonly WordIndexType[];
    /** The words to let through. */
    allowed: ReadonlySet<string>;
    /** The caller's words as they are reported, by their plain form. */
    extra: ReadonlyMap<string, string>;
    /** The length of the longest key of `extra`. */
    longestExtra: number;
    /** Splits text written without spaces. */
    segmenter: Intl.Segmenter;
};

/**
 * The caller's entries of several words, stored word by word, so that entries
 * that start alike are read once.
 */
type PhraseTreeType = {
    /** The entry that ends here, as it is reported. */
    word?: string;
    /** The words that can follow after spaces or hyphens. */
    spaced: BranchType;
    /** The words that can follow after an apostrophe. */
    quoted: BranchType;
};

/** The next words of entries, by their plain form. */
type BranchType = {
    /** The words, to find the one that a token writes. */
    words: WordIndexType;
    /** What follows each word. */
    next: Map<string, PhraseTreeType>;
};

/** The characters read in place of a letter. `1` can also be an `l`. */
const disguises: Readonly<Record<string, string>> = {
    "0": "o",
    "3": "e",
    "4": "a",
    "5": "s",
    "7": "t",
    "@": "a",
    $: "s",
    "!": "i",
    "|": "i",
    "+": "t",
};

/** Characters that are punctuation at the edge of a word. */
const edgeSymbols = "!*|+";

/** What separates the words of an entry: spaces and hyphens, or an apostrophe. */
const jointExpression = /([\s_\p{Pd}]+|['’])/u;

/** Spaces, hyphens and underscores, which all separate the words of an entry. */
const spacingExpression = /^[\s_\p{Pd}]+$/u;

/** Letters of the scripts that are written without spaces between words. */
const unspacedScripts =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

/** A longer run of characters is not compared with wildcards. */
const maximumWildcardLength = 30;

let englishIndex: WordIndexType | undefined;

/**
 * Finds offensive words in the text.
 *
 * The call takes the text itself or one arguments object. Only whole words are
 * found, so `"class"` and `"Scunthorpe"` pass. Case and Latin accents are
 * ignored, and a decomposed accent is the composed letter. With a Turkish or
 * Azerbaijani `locale`, `ı` and `i` are two letters, with the capitals `I` and
 * `İ`, so `sık` is not `sik`. `ß` reads as `ss`, so give German text
 * `locale: "de"`, or the English list reads `aß` as `ass`. Simple disguises are
 * read: digits and symbols for letters (`sh1t`, `a$$`), `*` inside a word of 4
 * to 30 characters (`f*ck`) and a letter repeated three times or more
 * (`fuuuck`). Letters spaced apart (`f u c k`) and words joined together
 * (`MyAssHat`) are not found. Text written without spaces, such as Japanese,
 * Chinese or Thai, is split into words with `Intl.Segmenter`. A number, also
 * with a plural `s` as in `717s`, is never a match, and neither is one capital
 * letter before digits, such as the road `A55` or the amount `A$5`. Each find is
 * listed in the order of the text.
 *
 * The built-in list holds about 160 English words that are offensive in
 * nearly every use, swear words and slurs among them. It is chosen from the
 * word list of `cuss` (MIT license, Titus Wormer). It leaves out mild words
 * such as `damn`, `hell` and `crap`, and words with a common innocent
 * meaning such as `cock`, `dick` and `tits`; add those with `extraWords`.
 * No list catches everything, and a listed word can be innocent in context,
 * such as `ass` for a donkey or `Kike` as a person's name; let those through
 * with `allowedWords`. Text with no find returns `[]`. Nothing throws and no
 * input is mutated.
 *
 * @decision A code with two or more capitals, such as the postcode `SH17`, is
 * read as a disguise, because it is also written as one; `allowedWords` lets a
 * code through.
 * @example
 * findProfanity("What the f*ck") // [{ word: "fuck", start: 9, end: 13 }]
 * findProfanity("A class in Scunthorpe") // []
 * findProfanity({ text: "Damn it", extraWords: ["damn"] })
 * // [{ word: "damn", start: 0, end: 4 }]
 * findProfanity({ text: "buy v bucks", extraWords: ["v-bucks"] })
 * // [{ word: "v-bucks", start: 4, end: 11 }]
 * @see {@link removeStopWords} Drops common words from a text.
 */
export function findProfanity(
    input: string | FindProfanityArgumentsType,
): ProfanityMatchType[] {
    const {
        text,
        locale,
        extraWords = [],
        allowedWords = [],
    } = readTextArguments<FindProfanityArgumentsType>(input);
    const language = readLanguage(locale);
    // A list split from a file can leave a space or a `\r` on its entries.
    const entries = extraWords.map((word) => word.trim());
    // Words are compared in plain form and reported as the caller wrote them.
    const extra = new Map(
        entries.map((word) => [
            toPlainForm(word, language),
            toLowerCaseOf(word, language),
        ]),
    );
    extra.delete("");
    const indexes = [buildIndex(extra.keys())];
    if (language === "en") indexes.push(readEnglishIndex());
    const allowed = new Set(
        allowedWords.map((word) => toPlainForm(word.trim(), language)),
    );
    const phrases = buildPhraseTree({
        words: entries,
        language,
        allowed: new Set(
            allowedWords.map((word) => toPhraseForm(word, language)),
        ),
    });
    const search: SearchType = {
        language,
        indexes,
        allowed,
        extra,
        longestExtra: Array.from(extra.keys()).reduce(
            (longest, word) => Math.max(longest, word.length),
            0,
        ),
        segmenter: new Intl.Segmenter(readLocale(locale), {
            granularity: "word",
        }),
    };

    const matches: ProfanityMatchType[] = [];
    const tokens = Array.from(text.matchAll(/[\p{L}\p{M}\p{N}@$*!|+]+/gu));
    let next = 0;
    for (const [position, token] of tokens.entries()) {
        if (position < next) continue;
        const phrase = matchPhrase({
            text,
            language,
            tokens,
            position,
            phrases,
        });
        if (phrase !== undefined) {
            matches.push(phrase.match);
            next = phrase.next;
            continue;
        }

        for (const { word, start, end } of matchParts(token[0], search)) {
            matches.push({
                word: extra.get(word) ?? word,
                start: token.index + start,
                end: token.index + end,
            });
        }
    }

    return matches;
}

/**
 * The form words are compared in: folded, lower case, no Latin accents. `ı`
 * stays apart from `i` in a language that has both.
 */
function toPlainForm(word: string, language: string): string {
    const lower = toLowerCaseOf(foldText(word), language);

    return hasDotlessI(language)
        ? lower.split("ı").map(removeDiacritics).join("ı")
        : removeDiacritics(lower);
}

/** Groups `words` by their squeezed form. */
function buildIndex(words: Iterable<string>): WordIndexType {
    const index: WordIndexType = new Map();
    for (const word of words) addToIndex(index, word);

    return index;
}

/** The index of the built-in list, built on the first call. */
function readEnglishIndex(): WordIndexType {
    englishIndex ??= buildIndex(englishProfanity.trim().split(/\s+/u));

    return englishIndex;
}

/** The plain form, with one space for each run of spaces and hyphens. */
function toPhraseForm(word: string, language: string): string {
    return toPlainForm(word, language)
        .split(jointExpression)
        .map((piece) => (spacingExpression.test(piece) ? " " : piece))
        .join("")
        .trim();
}

/** The entries of several words that are not let through, as one tree. */
function buildPhraseTree({
    words,
    language,
    allowed,
}: {
    words: readonly string[];
    language: string;
    allowed: ReadonlySet<string>;
}): PhraseTreeType {
    const root = createPhraseNode();
    for (const word of words) {
        const form = toPhraseForm(word, language);
        // Words and the joints between them take turns.
        const pieces = form.split(jointExpression);
        if (pieces.length < 3 || pieces.includes("") || allowed.has(form)) {
            continue;
        }

        let node = root;
        for (let position = 0; position < pieces.length; position += 2) {
            const joint = pieces[position - 1];
            const branch =
                joint === undefined || joint === " "
                    ? node.spaced
                    : node.quoted;
            const plain = pieces[position]!;
            let child = branch.next.get(plain);
            if (child === undefined) {
                child = createPhraseNode();
                branch.next.set(plain, child);
                addToIndex(branch.words, plain);
            }

            node = child;
        }

        node.word = toLowerCaseOf(word, language);
    }

    return root;
}

/** A place in the tree with nothing after it. */
function createPhraseNode(): PhraseTreeType {
    return {
        spaced: { words: new Map(), next: new Map() },
        quoted: { words: new Map(), next: new Map() },
    };
}

/** Puts `word` in the group of its squeezed form. */
function addToIndex(index: WordIndexType, word: string): void {
    const key = squeeze(word);
    const group = index.get(key);
    if (group === undefined) index.set(key, [word]);
    else group.push(word);
}

/**
 * The longest of the caller's entries of several words that starts at the
 * token at `position`, with the position of the token after it.
 */
function matchPhrase({
    text,
    language,
    tokens,
    position,
    phrases,
}: {
    text: string;
    language: string;
    tokens: readonly RegExpExecArray[];
    position: number;
    phrases: PhraseTreeType;
}): { match: ProfanityMatchType; next: number } | undefined {
    let node = phrases;
    let branch = node.spaced;
    let start = 0;
    let end = 0;
    let found: { match: ProfanityMatchType; next: number } | undefined;
    for (let last = position; last < tokens.length; last += 1) {
        const token = tokens[last]!;
        if (last > position) {
            const gap = text.slice(end, token.index);
            if (spacingExpression.test(gap)) branch = node.spaced;
            else if (gap === "'" || gap === "’") branch = node.quoted;
            else break;
        }

        const part = matchPart(token[0], branch, language);
        if (part === undefined) break;
        node = part.node;
        if (last === position) start = token.index + part.start;
        end = token.index + part.end;
        if (node.word !== undefined) {
            found = {
                match: { word: node.word, start, end },
                next: last + 1,
            };
        }
    }

    return found;
}

/** The next word of an entry that `token` writes, read as a single word is. */
function matchPart(
    token: string,
    { words, next }: BranchType,
    language: string,
): { node: PhraseTreeType; start: number; end: number } | undefined {
    if (next.size === 0) return undefined;
    const [start, end] = trimSpan(token, isEdgeSymbol);
    // A number, such as the `22` of `catch 22`, is compared as it is.
    const node = next.get(toPlainForm(token.slice(start, end), language));
    if (node !== undefined) return { node, start, end };
    const match = matchToken(token, {
        language,
        indexes: [words],
        allowed: new Set(),
    });
    if (match === undefined) return undefined;

    return { node: next.get(match.word)!, start: match.start, end: match.end };
}

/**
 * The finds of a token: the whole token, or else its parts between `!`, `|`
 * and `+`, so that `shit!now` is found.
 */
function matchParts(token: string, search: SearchType): ProfanityMatchType[] {
    const whole = matchToken(token, search);
    if (whole !== undefined) return [whole];
    if (search.allowed.has(toPlainForm(token, search.language))) return [];

    const found: ProfanityMatchType[] = [];
    for (const part of token.matchAll(/[^!|+]+/gu)) {
        // A part that is the whole token has been read above.
        const match =
            part[0] === token ? undefined : matchToken(part[0], search);
        const matches =
            match === undefined ? matchSegments(part[0], search) : [match];
        for (const { word, start, end } of matches) {
            found.push({
                word,
                start: part.index + start,
                end: part.index + end,
            });
        }
    }

    return found;
}

/**
 * The finds in the words of a part written without spaces. A caller's word
 * that the segmenter cuts in two or more is found across those words.
 */
function matchSegments(part: string, search: SearchType): ProfanityMatchType[] {
    if (!unspacedScripts.test(part)) return [];

    const segments = Array.from(search.segmenter.segment(part));
    const found: ProfanityMatchType[] = [];
    let next = 0;
    for (const [position, { segment, index }] of segments.entries()) {
        if (index < next) continue;
        const end = findExtraEnd(segments, position, search);
        if (end !== undefined) {
            const word = toPlainForm(part.slice(index, end), search.language);
            if (!search.allowed.has(word)) {
                found.push({ word, start: index, end });
            }

            next = end;
            continue;
        }

        const match = matchToken(segment, search);
        if (match === undefined) continue;
        found.push({
            word: match.word,
            start: index + match.start,
            end: index + match.end,
        });
    }

    return found;
}

/**
 * The index past the longest of the caller's words that starts at the segment
 * at `position` and ends with a segment.
 */
function findExtraEnd(
    segments: readonly Intl.SegmentData[],
    position: number,
    { language, extra, longestExtra }: SearchType,
): number | undefined {
    let form = "";
    let found: number | undefined;
    for (let last = position; last < segments.length; last += 1) {
        const { segment, index } = segments[last]!;
        form += toPlainForm(segment, language);
        if (form.length > longestExtra) break;
        if (extra.has(form)) found = index + segment.length;
    }

    return found;
}

/**
 * The listed word a token holds, with its place in the token. The token is
 * read without its edge punctuation, then without every digit and symbol at
 * its edges, such as the `99` of `shit99`.
 */
function matchToken(
    token: string,
    {
        language,
        indexes,
        allowed,
    }: Pick<SearchType, "language" | "indexes" | "allowed">,
): ProfanityMatchType | undefined {
    const outer = trimSpan(token, isEdgeSymbol);
    const inner = trimSpan(
        token,
        (character) => !/[\p{L}\p{M}]/u.test(character),
    );
    const isSame = outer[0] === inner[0] && outer[1] === inner[1];
    for (const [start, end] of isSame ? [outer] : [outer, inner]) {
        const part = token.slice(start, end);
        // A number, such as `717s`, or a run of symbols is not a disguise, and
        // `A55` is the code of a road or a model, and `A$5` an amount of money.
        if (!/\p{L}/u.test(part.replace(/s$/iu, ""))) continue;
        if (/^\p{Lu}\$?\p{N}+s?$/u.test(part)) continue;
        const plain = toPlainForm(part, language);
        if (allowed.has(plain)) return undefined;
        const word = findWord(plain, indexes, language);
        if (word === undefined) continue;

        return allowed.has(word) ? undefined : { word, start, end };
    }

    return undefined;
}

/** Whether a character is punctuation at the edge of a word. */
function isEdgeSymbol(character: string): boolean {
    return edgeSymbols.includes(character);
}

/** The start and end of `token` without the edge characters `isEdge` takes. */
function trimSpan(
    token: string,
    isEdge: (character: string) => boolean,
): [number, number] {
    let start = 0;
    let end = token.length;
    while (start < end && isEdge(token.charAt(start))) start += 1;
    while (end > start && isEdge(token.charAt(end - 1))) end -= 1;

    return [start, end];
}

/** The listed word that `plain` writes, as it is or disguised. */
function findWord(
    plain: string,
    indexes: readonly WordIndexType[],
    language: string,
): string | undefined {
    const forms = new Set([
        plain,
        undisguise(plain, "i"),
        undisguise(plain, "l"),
        ...(hasDotlessI(language) ? [undisguise(plain, "ı")] : []),
    ]);
    for (const form of forms) {
        for (const index of indexes) {
            const word = form.includes("*")
                ? findWildcard(form, index)
                : index
                      .get(squeeze(form))
                      ?.find((listed) => isStretched(form, listed));
            if (word !== undefined) return word;
        }
    }

    return undefined;
}

/**
 * `word` with the letter each disguise stands for, and `one` for a `1`. An `ı`
 * is also written `!` or `|`.
 */
function undisguise(word: string, one: "i" | "l" | "ı"): string {
    return word.replace(/[013457@$!|+]/gu, (character) => {
        if (character === "1") return one;
        const letter = disguises[character]!;

        return letter === "i" && one === "ı" ? one : letter;
    });
}

/** `word` with each run of one character cut to one. */
function squeeze(word: string): string {
    return word.replace(/(.)\1+/gsu, "$1");
}

/**
 * The first listed word that `form` writes with `*` for some letters. A form
 * under four characters, such as `a*s`, can as well be a product.
 */
function findWildcard(form: string, index: WordIndexType): string | undefined {
    if (form.length < 4 || form.length > maximumWildcardLength) {
        return undefined;
    }

    for (const group of index.values()) {
        const word = group.find(
            (listed) =>
                listed.length === form.length &&
                Array.from(form).every(
                    (character, position) =>
                        character === "*" || character === listed[position],
                ),
        );
        if (word !== undefined) return word;
    }

    return undefined;
}

/**
 * Whether `form` is `listed`, or `listed` with a letter repeated three times
 * or more. Both have the same squeezed form.
 */
function isStretched(form: string, listed: string): boolean {
    const listedRuns = listRuns(listed);

    return listRuns(form).every(({ length }, index) => {
        const listedLength = listedRuns[index]!.length;

        return (
            length === listedLength || (length >= 3 && length >= listedLength)
        );
    });
}

/** The runs of one character that make up `word`, in order. */
function listRuns(word: string): string[] {
    return word.match(/(.)\1*/gsu) ?? [];
}
