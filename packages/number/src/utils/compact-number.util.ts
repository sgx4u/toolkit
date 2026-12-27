import { englishCompactSuffixes } from "../constants/compact-suffixes.constant.js";
import { readCached } from "./locale-cache.util.js";

/**
 * The suffixes of one locale, as written and in lower case. `null` marks one
 * that the locale writes for two sizes.
 */
type SuffixesType = {
    exact: Map<string, number | null>;
    anyCase: Map<string, number | null>;
};

/**
 * Numbers that, times powers of ten, take every plural form of a compact word,
 * such as the Lower Sorbian `miliony` of 3 and the Macedonian `мј.` of 101.
 */
const pluralLeads = [1, 1.01, 1.02, 1.03, 1.1, 1.5, 2, 2.1, 3, 4, 5, 6];

/** A ledger writes this for a credit, so it is not read as a crore. */
const creditMark = "CR";

/**
 * The languages whose readers take a `T` after a number for a thousand, as in
 * the German `5 TEUR`, though `Intl` does not write it.
 */
const thousandByLetterT = /^(?:de|nb|nl|nn|no|pl|sv)\b/i;

/** The suffixes of each locale read so far. */
const localeSuffixes = new Map<string, SuffixesType>();

/**
 * What `suffix` multiplies by in `locale`: what `Intl` compact notation writes
 * there, or else an English suffix. `prefix` is the word that stands before the
 * number, as some locales write it, and only `Intl` gives those. Letter case
 * matters only where the locale writes two suffixes that differ by it alone.
 * A word that the locale writes for two sizes, such as the Bengali crore, and
 * any other text give `undefined`.
 */
export function readCompactMultiplier(
    suffix: string,
    locale: string,
    prefix = "",
): number | undefined {
    const written = joinAffixes(prefix, suffix);
    if (written === creditMark) return undefined;

    const own = findLocaleMultiplier(written, locale);
    if (own !== undefined) return own ?? undefined;

    return readEnglishMultiplier(written, locale);
}

/**
 * What `suffix` multiplies an amount of money by. The words of the locale come
 * before the English ones and before `MM` for a million, and include those it
 * writes only in money, such as the `MRD` of Peru. `Intl` writes a few for one
 * power of ten in money and for another in plain numbers, such as the `G` of
 * Kabyle, and those give `undefined`.
 */
export function readMoneyMultiplier(
    suffix: string,
    locale: string,
): number | undefined {
    const written = normalizeSuffix(suffix);
    if (written === creditMark) return undefined;

    const plain = findLocaleMultiplier(written, locale);
    const inMoney = findLocaleMultiplier(written, locale, "USD");
    if (plain === null || inMoney === null) return undefined;
    if (plain !== undefined && inMoney !== undefined) {
        return plain === inMoney ? plain : undefined;
    }

    return (
        plain ??
        inMoney ??
        readEnglishMultiplier(written, locale) ??
        (written === "MM" ? 1e6 : undefined)
    );
}

/**
 * Whether `locale` writes `suffix` after a large number or amount, or its
 * readers take it for a thousand.
 */
export function isLocaleSuffix(suffix: string, locale: string): boolean {
    const written = normalizeSuffix(suffix);

    return (
        isThousandByLetterT(written, locale) ||
        findLocaleMultiplier(written, locale) !== undefined ||
        findLocaleMultiplier(written, locale, "USD") !== undefined
    );
}

/** What an English suffix multiplies by, where `locale` has no other use for it. */
function readEnglishMultiplier(
    written: string,
    locale: string,
): number | undefined {
    return isThousandByLetterT(written, locale)
        ? undefined
        : englishCompactSuffixes.get(written.toLowerCase());
}

/** Whether `written` is the `T` that readers of `locale` take for a thousand. */
function isThousandByLetterT(written: string, locale: string): boolean {
    return /^t$/i.test(written) && thousandByLetterT.test(locale);
}

/**
 * What the word `written` multiplies by in the compact notation of `locale`:
 * `null` when it stands for two sizes, `undefined` when it is not written.
 */
function findLocaleMultiplier(
    written: string,
    locale: string,
    currency?: string,
): number | null | undefined {
    const suffixes = readLocaleSuffixes(locale, currency);
    const exact = suffixes.exact.get(written);

    return exact === undefined
        ? suffixes.anyCase.get(written.toLowerCase())
        : exact;
}

/** The one key of the words before and after a number. */
function joinAffixes(prefix: string, suffix: string): string {
    const after = normalizeSuffix(suffix);

    return prefix === "" ? after : `${normalizeSuffix(prefix)}\0${after}`;
}

/** `suffix` in the one form that two ways of writing it share. */
function normalizeSuffix(suffix: string): string {
    const spaced = suffix.trim().replace(/\s+/g, " ");

    return spaced.endsWith(".") ? spaced.slice(0, -1) : spaced;
}

/**
 * The suffixes of `Intl` compact notation in `locale`, a valid tag, read once,
 * for plain numbers or for amounts of `currency`.
 */
function readLocaleSuffixes(locale: string, currency?: string): SuffixesType {
    return readCached(localeSuffixes, `${locale} ${currency ?? ""}`, () => {
        const suffixes = { exact: new Map(), anyCase: new Map() };
        for (const compactDisplay of ["short", "long"] as const) {
            const formatter = new Intl.NumberFormat(locale, {
                notation: "compact",
                compactDisplay,
                ...(currency !== undefined && { style: "currency", currency }),
            });
            addSuffixes(suffixes, formatter);
        }

        return suffixes;
    });
}

/** Adds what `formatter` writes after large numbers. */
function addSuffixes(
    suffixes: SuffixesType,
    formatter: Intl.NumberFormat,
): void {
    for (let exponent = 3; exponent <= 14; exponent += 1) {
        for (const lead of pluralLeads) {
            const parts = formatter.formatToParts(lead * 10 ** exponent);
            const number = parts.findIndex((part) => part.type === "integer");
            const suffix = joinAffixes(
                readCompactWord(parts.slice(0, number + 1)),
                readCompactWord(parts.slice(number + 1)),
            );
            const shownDigits = parts
                .filter((part) => part.type === "integer")
                .reduce((count, { value }) => count + [...value].length, 0);
            // A word alone, such as `mille`, shows no number to divide by.
            if (shownDigits === 0 || suffix === "") continue;
            const multiplier = 10 ** (exponent - shownDigits + 1);
            addSize(suffixes.exact, suffix, multiplier);
            addSize(suffixes.anyCase, suffix.toLowerCase(), multiplier);
        }
    }
}

/** Sets `key`, or marks it when it already stands for another size. */
function addSize(
    map: Map<string, number | null>,
    key: string,
    size: number,
): void {
    const known = map.get(key);
    map.set(key, known === undefined || known === size ? size : null);
}

/**
 * The compact word in `parts`, with what stands inside it, such as the hyphen
 * of the Nheengatu `miliãu-ita`, or nothing.
 */
function readCompactWord(parts: Intl.NumberFormatPart[]): string {
    const types = parts.map((part) => part.type);

    return parts
        .slice(types.indexOf("compact"), types.lastIndexOf("compact") + 1)
        .map((part) => part.value)
        .join("");
}
