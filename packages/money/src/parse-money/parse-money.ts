import type { MoneyType } from "../types/money.type.js";
import { parseCompactNumber, parseCurrency } from "@sgx4u/number";
import type { ParseMoneyArgumentsType } from "./parse-money.type.js";
import { readRatio } from "../utils/decimal.util.js";
import { assertCurrencyCode } from "../utils/money.util.js";
import { createMoneyFormatter } from "../utils/format.util.js";
import { currencyMarks } from "../data/currency-marks.data.js";
import { getCurrencyExponent } from "../get-currency-exponent/get-currency-exponent.js";

/**
 * Largest amount read from text, in minor units. A number holds every digit up
 * to here.
 */
const maximumAmount = 1_000_000_000_000_000n;

/** Longest text read. */
const maximumLength = 100;

/**
 * Invisible marks that set the direction of text, and the zero-width space that
 * stands for the escudo of Cape Verde.
 */
const directionMarks = /[\u061C\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/** A dot before the number that ends no abbreviation, as in `..5`. */
const strayDot = /(?<![\p{L}\p{M}/])\.$/u;

/** Signs and parentheses, which are neither currency marks nor suffixes. */
const signs = /[()+\u2212-]/g;

/**
 * A written amount cut into its number, the text on each side without signs,
 * and the signs and parentheses of each side.
 */
type WrittenType = {
    before: string;
    number: string;
    after: string;
    signsBefore: string;
    signsAfter: string;
};

/**
 * Reads an amount written for a locale into a money value of a currency you
 * name.
 *
 * The text is read as `parseCurrency` of `@sgx4u/number` reads it: the digits
 * and separators of the locale, a minus sign or parentheses for a negative
 * amount, and a suffix such as `K`, `lakh` or `Cr`, which is part of the
 * amount, but not `CR` in capitals, which a ledger writes for a credit. `Cr` is
 * always a crore, so take it off the text of a ledger that means a credit. The
 * dashes of `5.-`, `5,--` or `5.–` and the Indian `/-` of `₹500/-` stand for no
 * cents, not for a minus sign. A plus sign after the number, as in `$5+`, means
 * that amount or more, so it gives `undefined`. A text with no currency mark is
 * read as `currency`. A mark must be one of `currency`: its code, a symbol `Intl`
 * writes for it in the locale or in English, or a common way of writing it. A
 * mark that several currencies share, such as `$` or `kr`, counts for each of
 * them. The decimals are those of {@link getCurrencyExponent}, so `IQD 12.345`
 * is read though `Intl` shows no decimals for IQD. Text that is not such an
 * amount, names another currency, has more decimals than the currency, is above
 * 10^15 minor units or is longer than 100 characters gives `undefined`; nothing
 * is rounded. Some compact forms of a few locales, such as `bn`, `my`, `ne`,
 * `si` and `sw`, are not read and give `undefined`, and so do amounts of `tok`
 * written with digit groups, which it sizes unevenly.
 *
 * @throws {@link RangeError} When `currency` is not three letters, or the
 * locale is not a language tag.
 * @example
 * parseMoney({ text: "$1,234.50", currency: "USD" }) // { amount: 123450, currency: "USD" }
 * parseMoney({ text: "1.234,50 €", currency: "EUR", locale: "de" }) // { amount: 123450, currency: "EUR" }
 * parseMoney({ text: "$1.2K", currency: "USD" }) // { amount: 120000, currency: "USD" }
 * parseMoney({ text: "€5", currency: "USD" }) // undefined
 * parseMoney({ text: "₹500/-", currency: "INR" }) // { amount: 50000, currency: "INR" }
 * parseMoney({ text: "¥1.5", currency: "JPY" }) // undefined
 * @see {@link formatMoney}
 * @see {@link fromMajorUnits} Reads a plain decimal.
 */
export function parseMoney({
    text,
    currency,
    locale = "en",
}: ParseMoneyArgumentsType): MoneyType | undefined {
    assertCurrencyCode(currency, "parseMoney", "currency");
    const code = currency.toUpperCase();
    const marks = readMarks(code, locale);
    if (text.length > maximumLength) return undefined;

    const written = splitWritten(text);
    if (strayDot.test(written.before)) return undefined;

    const value =
        readWithoutMark(written, code, marks, locale) ??
        readAsWritten(text, written, code, marks, locale);
    if (value === undefined) return undefined;
    if (!keepsEveryDigit(written.number, value)) return undefined;

    const ratio = readRatio(value)!;
    const scaled = ratio.numerator * 10n ** BigInt(getCurrencyExponent(code));
    const amount = scaled / ratio.denominator;
    if (scaled % ratio.denominator !== 0n) return undefined;
    if (amount > maximumAmount || amount < -maximumAmount) return undefined;

    return { amount: Number(amount), currency: code };
}

/**
 * The ways of writing `currency` in `locale`, without dots, or a `RangeError`
 * for a locale `Intl` cannot read.
 */
function readMarks(currency: string, locale: string): Set<string> {
    const marks = new Set<string>();
    for (const tag of new Set([locale, "en"])) {
        for (const currencyDisplay of ["symbol", "narrowSymbol"] as const) {
            const symbol = createMoneyFormatter({
                currency,
                locale: tag,
                currencyDisplay,
                functionName: "parseMoney",
            })
                .formatToParts(1)
                .find((part) => part.type === "currency");
            marks.add(tidyMark(symbol?.value ?? ""));
        }
    }
    for (const [mark, currencies] of Object.entries(currencyMarks)) {
        if (currencies.includes(currency)) marks.add(mark);
    }

    return marks;
}

/**
 * The number of `text`, with the dashes that stand for no cents, and what stands
 * on each side of it.
 */
function splitWritten(text: string): WrittenType {
    const bare = text.replace(directionMarks, "");
    let start = bare.search(/\p{Nd}/u);
    const tail = /[^\p{Nd}]*$/u.exec(bare)![0];
    // The dash of `5.-`, `5,--` or `5/-` belongs to the number: it is no minus.
    const noCents = /^(?:[.,]\s*|\s*\/)[-–—]+/u.exec(tail)?.[0] ?? "";
    const rest = tail.slice(noCents.length);
    const end = bare.length - rest.length;
    // `.5` starts with its decimal sign, but the dot of `Rs.5` ends a symbol.
    // `parseCurrency` refuses a sign that is not the one of the locale.
    if (/(?<![\p{L}/])[.,\u066B]$/u.test(bare.slice(0, start))) start -= 1;
    const before = bare.slice(0, start);

    return {
        before: before.replace(signs, " ").trim(),
        number: bare.slice(start, end),
        after: rest.replace(signs, " "),
        signsBefore: (before.match(signs) ?? []).join(""),
        signsAfter: (rest.match(signs) ?? []).join(""),
    };
}

/**
 * The amount, read after taking the marks of `currency` off as whole marks,
 * such as `$ US` or `F CFA`; `undefined` when no such mark is there, or when
 * what is left is not a number and at most a suffix.
 */
function readWithoutMark(
    { before, number, after, signsBefore, signsAfter }: WrittenType,
    currency: string,
    marks: Set<string>,
    locale: string,
): number | undefined {
    const isMark = (text: string): boolean => {
        const mark = tidyMark(text);

        return marks.has(mark) || mark.toUpperCase() === currency;
    };
    const isMarkedBefore = tidyMark(before) !== "";
    if (isMarkedBefore && !isMark(before)) return undefined;

    const words = after.split(/\s+/).filter(Boolean);
    // The longest run of words at the end that is a mark. One that is also a
    // suffix, such as the `K` of the kyat, is left to `readAsWritten`.
    const found = words.findIndex((_, index) => {
        const tail = words.slice(index).join(" ");

        return isMark(tail) && !isSuffix(tail, locale);
    });
    if (!isMarkedBefore && found < 0) return undefined;

    const suffix = words.slice(0, found < 0 ? words.length : found).join(" ");
    if (suffix !== "" && !isSuffix(suffix, locale)) return undefined;

    return parseCurrency({
        text: `${signsBefore}${getStandIn(currency)} ${number} ${suffix}${signsAfter}`,
        locale,
    });
}

/**
 * The amount as `parseCurrency` reads the whole text, when every mark in it is
 * one of `currency`.
 */
function readAsWritten(
    text: string,
    written: WrittenType,
    currency: string,
    marks: Set<string>,
    locale: string,
): number | undefined {
    const value = parseCurrency({ text, locale });
    if (value === undefined) return undefined;

    return isWrittenIn(written, currency, marks, locale) ? value : undefined;
}

/**
 * Whether `value` has every digit of the written number. A suffix only moves
 * the decimal point, so digits are lost only when the number has too many.
 */
function keepsEveryDigit(number: string, value: number): boolean {
    const written = [...number.matchAll(/\p{Nd}/gu)]
        .map(([digit]) => readDigit(digit))
        .join("");
    const read = String(Math.abs(value)).replace(".", "");
    const trim = (digits: string): string => digits.replace(/^0+|0+$/g, "");

    return trim(written) === trim(read);
}

/** A mark without dots or direction marks, with single spaces. */
function tidyMark(mark: string): string {
    return mark
        .replace(directionMarks, "")
        .replace(/\./g, "")
        .replace(/\s+/g, " ")
        .trim();
}

/** Whether `text` is a suffix that makes an amount larger, such as `lakh`. */
function isSuffix(text: string, locale: string): boolean {
    return (
        text === "MM" ||
        (parseCompactNumber({ text: `1 ${text}`, locale }) ?? 0) > 1
    );
}

/**
 * A code `parseCurrency` reads with the separators and decimals of `currency`,
 * which it may not know or may give other decimals, as for `CLF` and `IQD`.
 */
function getStandIn(currency: string): string {
    if (currency === "EUR") return currency;

    return getCurrencyExponent(currency) > 2 ? "KWD" : "USD";
}

/**
 * Whether every currency mark around the number is one of `currency`, so that
 * only a suffix such as `K` is left beside them.
 */
function isWrittenIn(
    { before, after }: WrittenType,
    currency: string,
    marks: Set<string>,
    locale: string,
): boolean {
    const compact = new Set([...marks].map(normalizeMark));
    const isMark = (word: string): boolean => {
        const mark = normalizeMark(word);

        return (
            mark === "" || compact.has(mark) || mark.toUpperCase() === currency
        );
    };
    const areMarks = (side: string): boolean =>
        isMark(side) || side.split(/\s+/).every(isMark);

    if (!areMarks(before)) return false;
    if (areMarks(after)) return true;

    // A mark may follow a suffix with no space, as in `1.2M€`.
    const suffix = after
        .split(/\s+/)
        .map((word) => (isMark(word) ? "" : removeMark(word, isMark)))
        .join(" ")
        .trim();

    // A `K` that `parseCurrency` does not count as a thousand is the kyat.
    return (
        parseCurrency({ text: `1${after}`, locale }) !== 1 &&
        isSuffix(suffix, locale)
    );
}

/** The value of a decimal digit of any script. */
function readDigit(digit: string): number {
    let zero = digit.codePointAt(0)!;
    // Each script has its ten digits in a row, starting at its zero.
    while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero -= 1;

    return (digit.codePointAt(0)! - zero) % 10;
}

/** A mark without spaces, dots or direction marks. */
function normalizeMark(mark: string): string {
    return tidyMark(mark).replace(/ /g, "");
}

/** `word` without the longest mark at its end. */
function removeMark(word: string, isMark: (text: string) => boolean): string {
    for (let start = 1; start < word.length; start += 1) {
        if (isMark(word.slice(start))) return word.slice(0, start);
    }

    return word;
}
