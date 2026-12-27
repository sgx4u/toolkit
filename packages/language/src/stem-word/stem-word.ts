import { foldText } from "../utils/folding.util.js";

/** Words whose stem no rule gives. */
const exceptions: ReadonlyMap<string, string> = new Map([
    ["skis", "ski"],
    ["skies", "sky"],
    ["idly", "idl"],
    ["gently", "gentl"],
    ["ugly", "ugli"],
    ["early", "earli"],
    ["only", "onli"],
    ["singly", "singl"],
    ["sky", "sky"],
    ["news", "news"],
    ["howe", "howe"],
    ["atlas", "atlas"],
    ["cosmos", "cosmos"],
    ["bias", "bias"],
    ["andes", "andes"],
]);

/** Starts of words whose first region begins right after them. */
const regionPrefixExpression =
    /^(?:gener|commun|arsen|past|univers|later|emerg|organ|inter)/u;

/** The endings of step 1b, longest first. */
const step1bEndings = ["eedly", "ingly", "edly", "eed", "ing", "ed"];

/** Words before `ing` that keep it, as in `evening`. */
const keepsIngExpression = /^(?:inn|out|cann|herr|earr|even)$/u;

/** The endings of step 2 and what replaces them. A longer one comes first. */
const step2Endings: ReadonlyArray<readonly [string, string]> = [
    ["ization", "ize"],
    ["ational", "ate"],
    ["fulness", "ful"],
    ["ousness", "ous"],
    ["iveness", "ive"],
    ["tional", "tion"],
    ["biliti", "ble"],
    ["lessli", "less"],
    ["ogist", "og"],
    ["entli", "ent"],
    ["ation", "ate"],
    ["alism", "al"],
    ["aliti", "al"],
    ["ousli", "ous"],
    ["iviti", "ive"],
    ["fulli", "ful"],
    ["enci", "ence"],
    ["anci", "ance"],
    ["abli", "able"],
    ["izer", "ize"],
    ["ator", "ate"],
    ["alli", "al"],
    ["bli", "ble"],
    ["ogi", "og"],
    ["li", ""],
];

/** The endings of step 3 and what replaces them. A longer one comes first. */
const step3Endings: ReadonlyArray<readonly [string, string]> = [
    ["ational", "ate"],
    ["tional", "tion"],
    ["alize", "al"],
    ["icate", "ic"],
    ["iciti", "ic"],
    ["ative", ""],
    ["ical", "ic"],
    ["ness", ""],
    ["ful", ""],
];

/** The endings step 4 drops. A longer one comes first. */
const step4Endings = [
    "ement",
    "able",
    "ible",
    "ance",
    "ence",
    "ment",
    "ant",
    "ent",
    "ism",
    "ate",
    "iti",
    "ous",
    "ive",
    "ize",
    "ion",
    "al",
    "er",
    "ic",
];

/** A short syllable that ends a word, as in `hop`, `at` and `past`. */
const shortEndExpression =
    /^past$|^[aeiouy][^aeiouy]$|[^aeiouy][aeiouy][^aeiouywxY]$/su;

/** Where the regions `R1` and `R2` of a word start. */
type RegionsType = { r1: number; r2: number };

/**
 * Returns the English Porter2 (Snowball English) stem of a word.
 *
 * The call takes the bare word. The word is lower-cased with the
 * locale-independent rules. An apostrophe is a letter, and `’` is read and
 * returned as `'`. An accent typed as a separate mark is composed. A word of
 * two letters or fewer is returned unchanged after that lower-casing. Nothing
 * throws and no input is mutated.
 *
 * @example
 * stemWord("consigned") // "consign"
 * stemWord("running") // "run"
 * stemWord("sky") // "sky"
 * @see {@link getSoundex} Encodes an English name as a four-character code.
 * @see {@link removeStopWords} Drops common words before a stem or a count.
 */
export function stemWord(text: string): string {
    const word = foldText(text).toLowerCase();
    const exception = exceptions.get(word);
    if (exception !== undefined) return exception;
    if (word.length <= 2) return word;

    const marked = markConsonantY(word.replace(/^'/u, ""));
    const regions = findRegions(marked);
    let stem = step1a(marked);
    stem = step1b(stem, regions);
    stem = step1c(stem);
    stem = step2(stem, regions);
    stem = step3(stem, regions);
    stem = step4(stem, regions);
    stem = step5(stem, regions);

    return stem.replaceAll("Y", "y");
}

/**
 * Writes a `y` that is a consonant as `Y`: one at the start or after a vowel.
 * The `y` at the start is no vowel for the letter after it.
 */
function markConsonantY(word: string): string {
    return word.replace(/^y|(?<=[aeiou]|.y)y/gsu, "Y");
}

/** The start of `R1` and `R2` in `word`. */
function findRegions(word: string): RegionsType {
    const prefix = regionPrefixExpression.exec(word)?.[0];
    const r1 = prefix?.length ?? findRegion(word, 0);

    return { r1, r2: findRegion(word, r1) };
}

/** Index after the first non-vowel that follows a vowel, starting at `from`. */
function findRegion(word: string, from: number): number {
    const offset = word.slice(from).search(/(?<=[aeiouy])[^aeiouy]/u);

    return offset === -1 ? word.length : from + offset + 1;
}

/** Step 1a: plurals and possessives. */
function step1a(word: string): string {
    const base = word.replace(/'(?:s'?)?$/u, "");
    if (base.endsWith("sses")) return base.slice(0, -2);
    if (/ie[ds]$/u.test(base)) return base.slice(0, base.length > 4 ? -2 : -1);
    if (!base.endsWith("s") || /[us]s$/u.test(base)) return base;

    // The vowel right before the `s` does not count, so `gas` stays.
    return /[aeiouy].+s$/su.test(base) ? base.slice(0, -1) : base;
}

/** Step 1b: past and progressive endings. */
function step1b(word: string, { r1 }: RegionsType): string {
    const ending = step1bEndings.find((suffix) => word.endsWith(suffix));
    if (ending === undefined) return word;

    const stem = word.slice(0, -ending.length);
    if (ending.startsWith("eed")) {
        const isKept = stem.length < r1 || /^(?:proc|exc|succ)$/u.test(stem);

        return isKept ? word : `${stem}ee`;
    }
    if (ending === "ing") {
        // `dying` gives `die`.
        if (/^[^aeiouy]y$/u.test(stem)) return `${stem.charAt(0)}ie`;
        if (keepsIngExpression.test(stem)) return word;
    }
    if (!/[aeiouy]/u.test(stem)) return word;

    if (/(?:at|bl|iz)$/u.test(stem)) return `${stem}e`;
    if (/(?:bb|dd|ff|gg|mm|nn|pp|rr|tt)$/u.test(stem)) {
        // `add`, `egg` and `off` keep both letters.
        return /^[aeo]..$/u.test(stem) ? stem : stem.slice(0, -1);
    }

    return stem.length === r1 && shortEndExpression.test(stem)
        ? `${stem}e`
        : stem;
}

/** Step 1c: a `y` at the end after a consonant that is not the first letter. */
function step1c(word: string): string {
    return word.replace(/(?<=.[^aeiouy])[yY]$/su, "i");
}

/** Step 2: derivational suffixes in R1. */
function step2(word: string, { r1 }: RegionsType): string {
    const found = step2Endings.find(([suffix]) => word.endsWith(suffix));
    if (found === undefined) return word;

    const [suffix, replacement] = found;
    const stem = word.slice(0, -suffix.length);
    const isKept =
        stem.length < r1 ||
        (suffix === "ogi" && !stem.endsWith("l")) ||
        (suffix === "li" && !/[cdeghkmnrt]$/u.test(stem));

    return isKept ? word : `${stem}${replacement}`;
}

/** Step 3: further derivational suffixes, in R1 or, for `ative`, in R2. */
function step3(word: string, { r1, r2 }: RegionsType): string {
    const found = step3Endings.find(([suffix]) => word.endsWith(suffix));
    if (found === undefined) return word;

    const [suffix, replacement] = found;
    const stem = word.slice(0, -suffix.length);

    return stem.length < (suffix === "ative" ? r2 : r1)
        ? word
        : `${stem}${replacement}`;
}

/** Step 4: residual suffixes in R2. */
function step4(word: string, { r2 }: RegionsType): string {
    const suffix = step4Endings.find((ending) => word.endsWith(ending));
    if (suffix === undefined) return word;

    const stem = word.slice(0, -suffix.length);
    const isKept =
        stem.length < r2 || (suffix === "ion" && !/[st]$/u.test(stem));

    return isKept ? word : stem;
}

/** Step 5: a final `e`, and one of a final `ll`. */
function step5(word: string, { r1, r2 }: RegionsType): string {
    const stem = word.slice(0, -1);
    const isInR2 = stem.length >= r2;
    if (word.endsWith("ll")) return isInR2 ? stem : word;
    if (!word.endsWith("e")) return word;

    return isInR2 || (stem.length >= r1 && !shortEndExpression.test(stem))
        ? stem
        : word;
}
