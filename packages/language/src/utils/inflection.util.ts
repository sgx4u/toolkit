import {
    alternativePlurals,
    compoundEndings,
    compoundLookalikes,
    irregularPlurals,
    singularsEndingInE,
    singularsEndingInHardCh,
    singularsEndingInS,
    singularsEndingInU,
    uncountableWords,
    vowelAcronyms,
} from "../data/inflection.data.js";

const uncountableSet = /* @__PURE__ */ new Set(uncountableWords);
const singularToPlural = /* @__PURE__ */ new Map(
    /* @__PURE__ */ Object.entries(irregularPlurals),
);
const pluralToSingular = /* @__PURE__ */ (() =>
    new Map([
        ...Object.entries(irregularPlurals).map(
            ([singular, plural]) => [plural, singular] as const,
        ),
        ...Object.entries(alternativePlurals),
    ]))();
const compoundLookalikeSet = /* @__PURE__ */ new Set(compoundLookalikes);
const singularInSSet = /* @__PURE__ */ new Set(singularsEndingInS);
const singularInESet = /* @__PURE__ */ new Set(singularsEndingInE);
const singularInUSet = /* @__PURE__ */ new Set(singularsEndingInU);
const hardChSet = /* @__PURE__ */ new Set(singularsEndingInHardCh);
/**
 * Unchanging nouns, alone or at the end of a compound such as `miniseries`.
 * `miseries`, `nurseries` and `brasseries` only end like one.
 */
const unchangedEndingExpression =
    /(?:(?<!mi|nur|s)series|species|sheep|fish|deer|salmon|trout|moose|bison|information|equipment)$/u;
const possessiveExpression = /(?:['’]s|s['’])$/iu;

/** `boys'`, whose apostrophe closes no quotation that the text opens. */
const pluralPossessiveExpression = /^(?!.*(?<![\p{L}\p{N}])['‘]).*s['’]$/isu;
/** `by` and `standby`, whose `y` belongs to the word `by`. */
const byCompoundExpression = /^(?:drive|fly|lay|pass|stand)?by$/u;
const sibilantExpression = /(?:s|x|z|ch|sh)$/u;
const consonantYExpression = /(?:[^aeiou]|qu)y$/u;
const headCompoundTails = ["-in-law", "-in-chief", "-at-law", "-of-war"];
const headCompounds = /^(?:passers?-by|runners?-up|hangers?-on|lookers?-on)$/u;
const vowelAcronymSet = /* @__PURE__ */ new Set(vowelAcronyms);

/**
 * Where a word of a name starts: after `_`, at the capital of `userMovie` and
 * `vCPUs`, and at the second word of `HTTPAlias`. A capital alone, as in
 * `SaaS`, or with the small `s` or `es` of `OSes`, starts no word.
 */
const nameBoundaryExpression =
    /(?<=_)|(?<=\p{Ll})(?=\p{Lu})(?!\p{Lu}(?:e?s)?$)|(?<=[\p{Lu}\d])(?=\p{Lu}\p{Ll}{2})(?!\p{Lu}es$)/u;

/** What can follow a word: spaces and sentence punctuation. */
const trailingExpression = /[\s.,;:!?…"'”’)\]}]/u;

/** The ending of a noun written for either number, as `file(s)`. */
const optionalPluralExpression = /(?<=\p{L})\((?:e?s|ies|ren)\)$/iu;

/**
 * The ` of ` of a phrase such as `cup of coffee`. The one of `out of stock
 * item` follows no noun.
 */
const ofExpression = /(?<=\S)(?<!(?:^|\s)out)\s+of\s+(?=\S)/iu;

/**
 * `glass`, `analysis`, `status`, `radius`, `nucleus`, `arthritis`,
 * `metropolis`, `serious`, and three-letter words such as `yes`.
 */
const singularInSExpression =
    /(?:ss|sis|itis|polis|[^aou]us|[ieu]ous|^[^aeiou][aeiou]s)$/u;

/**
 * Plurals of nouns in `-sis`, such as `analyses`, `mitoses` and `nemeses`,
 * matched by the letters before `ses`. `bases`, `doses` and `noses` are not
 * matched.
 */
const sisPluralExpression =
    /(?:ly|the|gno|mpha|cri|oa|ia|sta|ecta|enta|phy|sep|stal|lep|skep|ellip|cathar|kathar|exege|sege|mime|cente|ure|uen|uxe|mne|eme|(?<!pe)kine|phore|phere|pare|poie|gene|pede|ecdy|copre|diere|aere|hystere|cye|che|^noe|phthi|(?<!^c)op|cirrho|necro|fibro|sclero|oporo|thrombo|morpho|hypno|culo|io|eo|yto|ico|yco|rco|cco|aco|ido|idro|ydro|rdo|pto|pty|ito|eto|ato|teno|sto|stomo|ymo|emo|imo|smo|mmo|ano|ono|cino|chino|amino|kalo|kylo|chylo|ypho|spiro|uoro|uro|yro|dero|ntho|cho|myo|ipo|nulo|llo|ilo|loro|cyclo|thro|tero|hyo|phro|etro|ycno|ykno)ses$/u;

/**
 * `caches` and `headaches`, whose singular keeps the `e`. `beaches` has a vowel
 * before `a`.
 */
const achePluralExpression = /(?:^|[^aeiou])aches$/u;

/**
 * Plurals that add `es`: `glasses`, `wishes`, `boxes`, `waltzes`, `churches`,
 * `viruses`, `cargoes`.
 */
const addedEsExpression =
    /(?:ss|sh|x|tz|zz|ch|itis|polis|[ieu]ous|[^aeou]us|[^aeiou]o)es$/u;

/** A text split around the noun in it that is inflected. */
type PartsType = { head: string; noun: string; tail: string };

/**
 * The singular form of `word`, keeping the caller's casing. A possessive such
 * as `child's` or `boys'` stays.
 */
export function singularForm(word: string): string {
    const parts = splitAroundNoun(word);
    if (parts !== undefined) {
        return parts.head + singularForm(parts.noun) + parts.tail;
    }

    return matchCase({ original: word, replacement: toSingularLower(word) });
}

/**
 * The plural form of `word`, keeping the caller's casing.
 *
 * The word is reduced to a singular first, so a plural input is not
 * pluralized twice. A second plural such as `cacti` stays.
 */
export function pluralForm(word: string): string {
    const lower = word.toLowerCase();
    // `DOS` and `SOS` are acronyms, not the plurals that `dos` and `sos` are.
    if (
        Object.hasOwn(alternativePlurals, lower) &&
        !vowelAcronymSet.has(word)
    ) {
        return word;
    }

    const parts = splitAroundNoun(word);
    if (parts !== undefined) {
        return parts.head + pluralForm(parts.noun) + parts.tail;
    }

    // A single letter, as the `D` of `3-D`, is kept like an acronym.
    if (isAcronym(word) || /^[A-Z]$/u.test(word)) {
        return `${word}${/[SXZ]$/u.test(word) ? "es" : "s"}`;
    }

    return matchCase({
        original: word,
        replacement: toPluralLower(toSingularLower(word)),
    });
}

/**
 * Finds the noun of a longer text: the word before ` of `, the last word of a
 * phrase, the first word of `mother-in-law`, the last part of a hyphenated
 * word or the last word of a name. Gives `undefined` for a single word.
 *
 * One call splits off one of these, so the caller splits the noun again.
 */
function splitAroundNoun(word: string): PartsType | undefined {
    return (
        splitRest(word) ??
        splitPhrase(word) ??
        splitHeadCompound(word) ??
        splitLastPart(word) ??
        splitName(word)
    );
}

/**
 * Splits off what follows the noun that is inflected: ` of ` and the words
 * after it, or else spaces and punctuation at the end. The dot of an
 * abbreviation such as `Ph.D.` stays on the noun.
 */
function splitRest(word: string): PartsType | undefined {
    let end = ofExpression.exec(word)?.index;
    if (end === undefined) {
        end = word.length;
        while (
            trailingExpression.test(word.charAt(end - 1)) &&
            // The apostrophe of `boys'` is part of the noun.
            !(
                /s['’]$/iu.test(word.slice(Math.max(0, end - 2), end)) &&
                pluralPossessiveExpression.test(word.slice(0, end))
            ) &&
            // The `)` of `file(s)` is part of the noun.
            !optionalPluralExpression.test(
                word.slice(Math.max(0, end - 6), end),
            )
        ) {
            end -= 1;
        }

        const last = word.slice(word.lastIndexOf(" ", end - 1) + 1, end);
        if (word.charAt(end) === "." && last.includes(".")) return undefined;
    }
    if (end === word.length) return undefined;

    return { head: "", noun: word.slice(0, end), tail: word.slice(end) };
}

/**
 * Splits a phrase before its last word. A phrase that is itself a lookalike
 * of a compound, such as `still life`, is read whole.
 */
function splitPhrase(word: string): PartsType | undefined {
    const match = /(?<=\s)\S+$/u.exec(word);
    const isLookalike = compoundLookalikeSet.has(
        word.toLowerCase().replace(/s$/u, ""),
    );
    if (match === null || isLookalike) return undefined;

    return { head: word.slice(0, match.index), noun: match[0], tail: "" };
}

/**
 * Splits a compound whose first word takes the plural, such as
 * `mother-in-law` or `passer-by`.
 */
function splitHeadCompound(word: string): PartsType | undefined {
    const lower = word.toLowerCase();
    let end = lower.length;
    let tail: string | undefined;
    // A loop, so that a long run of tails cannot overflow the call stack.
    do {
        tail = headCompoundTails.find(
            (ending) => end > ending.length && lower.endsWith(ending, end),
        );
        end -= tail?.length ?? 0;
    } while (tail !== undefined);

    if (headCompounds.test(lower)) end = lower.lastIndexOf("-");
    if (end === lower.length) return undefined;

    return { head: "", noun: word.slice(0, end), tail: word.slice(end) };
}

/**
 * Splits a hyphenated word before its last part, which is inflected as that
 * word alone.
 */
function splitLastPart(word: string): PartsType | undefined {
    const start = word.lastIndexOf("-") + 1;
    const last = word.slice(start);
    if (start === 0 || last === "") return undefined;

    return { head: word.slice(0, start), noun: last, tail: "" };
}

/**
 * Splits a camelCase, PascalCase or snake_case name before its last word. A
 * name the word lists know whole, such as `DevOps`, stays joined, and so do
 * the capitals that end `userDNA`, which are an acronym and not a shouted word.
 */
function splitName(word: string): PartsType | undefined {
    const lower = word.toLowerCase();
    if (uncountableSet.has(lower) || compoundLookalikeSet.has(lower)) {
        return undefined;
    }

    const last = word.split(nameBoundaryExpression).at(-1) as string;
    const isCapitals = /\p{Lu}/u.test(last) && !/\p{Ll}/u.test(last);
    if (last === word || (isCapitals && /\p{Ll}/u.test(word))) {
        return undefined;
    }

    return { head: word.slice(0, -last.length), noun: last, tail: "" };
}

/**
 * Whether `word` is an acronym in capitals, which takes a small `s`: a word
 * with a digit or without a vowel, such as `3D` or `PDF`, a known one such as
 * `API`, capitals with dots such as `M.D.`, or acronyms and one or two letters
 * joined by `&` or `/`, such as `Q&A` or `TCP/IP`. Another word in capitals is
 * read as a shouted word.
 */
function isAcronym(word: string): boolean {
    if (/[&/]/u.test(word)) {
        return word
            .split(/[&/]/u)
            .every((part) => /^[A-Z]{1,2}$/u.test(part) || isAcronym(part));
    }
    if (/^(?:\p{Lu}\.)+\p{Lu}\.?$/u.test(word)) return true;
    if (!/^(?=\d*[A-Z])[A-Z\d]{2,}$/u.test(word)) return false;

    return /\d|^[^AEIOUY]+$/u.test(word) || vowelAcronymSet.has(word);
}

/**
 * Keeps the part of `original` that the inflection did not change.
 *
 * `iPhone` becomes `iPhones`. A word in capitals stays in capitals.
 */
function matchCase({
    original,
    replacement,
}: {
    original: string;
    replacement: string;
}): string {
    if (original === original.toUpperCase() && /[A-Z]/u.test(original)) {
        return replacement.toUpperCase();
    }

    let kept = "";
    let matched = 0;
    for (const character of original) {
        const lower = character.toLowerCase();
        if (!replacement.startsWith(lower, matched)) break;

        kept += character;
        matched += lower.length;
    }

    return kept + replacement.slice(matched);
}

/** Lowercase singular form, or the word itself when it is already singular. */
function toSingularLower(word: string): string {
    const lower = word.toLowerCase();
    if (optionalPluralExpression.test(word)) {
        return toSingularLower(word.replace(optionalPluralExpression, ""));
    }
    if (isUncountable(lower) || singularToPlural.has(lower)) return lower;
    // The `s` of `child's` is not a plural ending.
    if (possessiveExpression.test(lower)) return lower;
    // The small `s` of `MCUs` or `OSes` marks a plural, whatever precedes it,
    // as in the `3s` of `MP-3s` and the `Cs` of `USB-Cs`.
    const acronym =
        /^((?=\d*[A-Z])[A-Z\d]{2,}|\d+|[B-DF-HJ-LNP-RTV-Z])(?:s|(?<=[SXZ])es)$/u.exec(
            word,
        )?.[1];
    if (acronym !== undefined) return acronym.toLowerCase();
    // So does the small `es` of `SaaSes`.
    if (/Ses$/u.test(word)) return lower.slice(0, -2);
    // The capital `S` of `VPS`, `B.S` or `SaaS` is a letter of the name.
    if (word.endsWith("S") && (isAcronym(word) || /\p{Ll}/u.test(word))) {
        return lower;
    }

    const irregular = pluralToSingular.get(lower);
    if (irregular !== undefined) return irregular;

    const pluralEnding = findCompoundEnding({ word: lower, form: "plural" });
    if (pluralEnding !== undefined) {
        return `${lower.slice(0, -irregularPlural(pluralEnding).length)}${pluralEnding}`;
    }

    if (!lower.endsWith("s") || lower.length < 3) return lower;
    if (singularInSSet.has(lower)) return lower;

    const withoutS = lower.slice(0, -1);
    if (singularInESet.has(withoutS) || singularInUSet.has(withoutS)) {
        return withoutS;
    }

    if (singularInSExpression.test(lower)) return lower;
    if (/(?:[^aeiou]|qu)ies$/u.test(lower) && lower.length > 4) {
        return `${lower.slice(0, -3)}y`;
    }

    const withoutEs = lower.slice(0, -2);
    // Before the `-sis` rule, so that `biases` gives `bias`.
    if (lower.endsWith("es") && singularInSSet.has(withoutEs)) return withoutEs;
    if (sisPluralExpression.test(lower)) return `${lower.slice(0, -2)}is`;
    if (addedEsExpression.test(lower) && !achePluralExpression.test(lower)) {
        return withoutEs;
    }

    return withoutS;
}

/** Whether the singular and plural of `word` are the same. */
function isUncountable(word: string): boolean {
    return uncountableSet.has(word) || unchangedEndingExpression.test(word);
}

/**
 * The irregular noun that ends a compound: `man` for `fireman` and `firemen`.
 */
function findCompoundEnding({
    word,
    form,
}: {
    word: string;
    form: "plural" | "singular";
}): string | undefined {
    if (compoundLookalikeSet.has(word)) return undefined;

    return compoundEndings.find((singular) =>
        word.endsWith(
            form === "singular" ? singular : irregularPlural(singular),
        ),
    );
}

/** The plural of an irregular singular noun. */
function irregularPlural(singular: string): string {
    return irregularPlurals[singular] as string;
}

/** Lowercase plural form of a singular word. */
function toPluralLower(singular: string): string {
    // A text of punctuation alone has no noun.
    if (singular === "" || isUncountable(singular)) return singular;
    if (possessiveExpression.test(singular)) return singular;
    if (hardChSet.has(singular)) return `${singular}s`;

    const irregular = singularToPlural.get(singular);
    if (irregular !== undefined) return irregular;

    const ending = findCompoundEnding({ word: singular, form: "singular" });
    if (ending !== undefined) {
        return `${singular.slice(0, -ending.length)}${irregularPlural(ending)}`;
    }

    if (singular.endsWith("sis") && singular.length > 3) {
        return `${singular.slice(0, -2)}es`;
    }
    if (byCompoundExpression.test(singular)) return `${singular}s`;
    if (consonantYExpression.test(singular)) {
        return `${singular.slice(0, -1)}ies`;
    }

    if (sibilantExpression.test(singular)) return `${singular}es`;

    return `${singular}s`;
}
