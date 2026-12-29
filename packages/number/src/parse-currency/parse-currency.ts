import type { ParseCurrencyArgumentsType } from "./parse-currency.type.js";
import {
    readLocalizedNumber,
    readNumberRules,
} from "../utils/locale-number.util.js";
import type { NumberRulesType } from "../utils/locale-number.util.js";
import {
    isLocaleSuffix,
    readMoneyMultiplier,
} from "../utils/compact-number.util.js";
import { multiplyDecimals } from "../utils/decimal.util.js";
import { readCached } from "../utils/locale-cache.util.js";

/**
 * Invisible marks that set the direction of text, and the zero-width space that
 * stands for the escudo of Cape Verde.
 */
const invisibleMarks = /[\u061C\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * The dashes that stand for no cents, as in `5.-`, `5,--` or `5,–`, with the
 * separator before them, or the Indian `/-`.
 */
const noCents = /^(?:([.,])\s*|\s*\/)[-–—]+/u;

/** The dash that ends an amount in yen, as in `¥10,000-`. */
const yenEnd = /^\s*[-–—−]+/u;

/** A dot before the number that ends no abbreviation, as in `..5`. */
const strayDot = /(?<![\p{L}\p{M}/])\.$/u;

/** Ways of writing a currency that `Intl` may not give as a symbol. */
const commonCurrencyMarks: ReadonlySet<string> = new Set([
    "US$",
    "$US",
    "CA$",
    "C$",
    "$CA",
    "A$",
    "AU$",
    "$AU",
    "HK$",
    "NZ$",
    "MX$",
    "Mex$",
    "NT$",
    "S$",
    "R$",
    "BN$",
    "T$",
    "Rs",
    "Fr",
    "SFr",
    "Sfr",
    "kr",
    "Kr",
    "zł",
    "лв",
    "руб",
    "р",
    "dh",
    "Dh",
    "DH",
    "KSh",
    "TL",
    "Euro",
    "euro",
    "euros",
    "元",
    "円",
    "원",
]);

/** Nothing, or currency signs alone. */
const signsOnly = /^[\p{Sc}.]*$/u;

/**
 * The symbols `Intl` writes for currencies, each with the first currency that
 * takes it, per locale read so far.
 */
const localeSymbols = new Map<string, Map<string, string>>();

/** The decimal places of each currency read so far. */
const fractionDigits = new Map<string, number>();

/**
 * A suffix that a currency follows with no space. A suffix in another script
 * than Latin ends where a currency sign or a Latin letter starts.
 */
const attachedSuffix =
    /^(?:(?:(?!\p{Script=Latin})[\p{L}\p{M}.])+(?=\p{Sc}|\p{Script=Latin})|[\p{L}\p{M}.]+(?=[€¥₩₹₽])|(?:MM|Mn|Bn|Cr|[KkM])(?=\p{Sc})|(?:thousand|lakhs?|lacs?|million|crores?|billion|trillion|[bmt]n)(?=[$£])|(?:MM|Mn|Bn|Cr|[KkMBT])(?=[A-Z]{3}$)|[万億亿兆만억조](?=\p{L}))/u;

/**
 * Reads an amount of money.
 *
 * The digits are those of the locale or 0 to 9, and the separators are the ones
 * it writes money with, which in places such as `en-DE` and `fr-CH` differ from
 * those of plain numbers. An amount that only the plain separators can read is
 * read with them. Where the money separators read a decimal and the plain ones
 * read a group, such as `€1.234` in `en-BE`, and the currency does not have
 * three decimals, the result is `undefined`.
 *
 * A currency mark may stand on each side, such as `$`, `US$`, `Rs.` or `EUR`: a
 * currency sign, a code that `Intl.supportedValuesOf("currency")` lists, or a
 * symbol that `Intl` writes in the locale or in English. Which currency it names
 * is not checked. The cent sign, as in `99¢`, counts an amount in cents, which
 * is not converted, so it gives `undefined`.
 *
 * A minus sign, or parentheses around the amount, make it negative. One dash or
 * more after a dot or a comma that follows the number, as in `5.-`, `5,--` or
 * `5.–`, stands for no cents, not for a minus sign, and no suffix is read after
 * it. So does the Indian `/-`, as in `₹500/-`, and a dash after a number that a
 * yen sign stands before, as in `¥10,000-`. Where the number before it has a
 * decimal part set off by the other separator, as `1.000,-` has in `en`, the
 * result is `undefined`.
 *
 * A suffix after the number that {@link parseCompactNumber} reads, such as `M`,
 * `lakh` or `Cr`, is part of the amount, and so is `MM` for a million. `CR` in
 * capitals is not a crore: a ledger writes it for a credit, so it gives
 * `undefined`. What the locale writes comes first, so `MM` is a thousand
 * million in `kea` and `pt-PT`. A suffix that the locale writes for two sizes,
 * or for another power of ten in money than in plain numbers, such as the `G`
 * of `kab`, gives `undefined`. So do letters that the locale writes after a
 * number when a currency sign follows them with no space and no rule above
 * tells the two apart, such as `1T$` in `en`: `T$` is also the Tongan paʻanga.
 *
 * A capital `KM` is the Bosnian mark. A capital `K` after a space is the
 * Myanmar kyat when no other mark stands beside the amount and the locale
 * writes the kyat as a `K` after the number, as `de` and `my` do; elsewhere, as
 * in `en`, it is a thousand.
 *
 * Text that is not such an amount gives `undefined`, and so do letters that are
 * neither a suffix nor a currency, such as `$5 mil`, where the amount could
 * otherwise come out too small. A locale that is not a valid language tag, such
 * as `de_DE`, gives `undefined` too.
 *
 * @decision A plus sign after the number, as in `$5+`, gives `undefined`, because it means that amount or more.
 * @decision A dash after an amount that starts with a yen sign, as in `¥10,000-`, ends the amount and is no minus sign, as Japanese receipts write it, except where the locale writes its minus sign there, as `fy` does.
 * @decision A `T` in German, Dutch, Norwegian, Polish and Swedish, as in `5 TEUR`, gives `undefined` unless `Intl` writes it there, because its readers take it for a thousand and not for a trillion.
 * @example
 * parseCurrency("$1,234.50") // 1234.5
 * parseCurrency("($20)") // -20
 * parseCurrency({ text: "CHF 5.-", locale: "de-CH" }) // 5
 * parseCurrency("99¢") // undefined
 * parseCurrency("$5+") // undefined
 * parseCurrency("Rs. 1,23,456/-") // 123456
 * parseCurrency("¥10,000-") // 10000
 * parseCurrency({ text: "5 TEUR", locale: "de" }) // undefined
 * parseCurrency("₹5,000 CR") // undefined
 * parseCurrency("$1.2M") // 1200000
 * parseCurrency("$5 mil") // undefined
 * parseCurrency("500 K") // 500000
 * parseCurrency({ text: "500 K", locale: "de" }) // 500
 * parseCurrency({ text: "1.234,50 €", locale: "de" }) // 1234.5
 * parseCurrency({ text: "JP¥1,235", locale: "en-DE" }) // 1235
 * @see {@link parseCompactNumber} Reads a short number without a currency.
 * @see {@link getCurrencySymbol} The symbol of a currency in a locale.
 */
export function parseCurrency(
    input: string | ParseCurrencyArgumentsType,
): number | undefined {
    const { text, locale = "en" } =
        typeof input === "string" ? { text: input } : input;
    const rules = readNumberRules(locale);
    if (rules === undefined) return undefined;

    let body = text.replace(invisibleMarks, "").trim();
    const enclosed = body.startsWith("(") && body.endsWith(")");
    if (enclosed) body = body.slice(1, -1).trim();

    const amount = splitAmount(body, rules, locale);
    if (amount === undefined) return undefined;

    const written = readAmount(amount, rules, locale);
    if (written === undefined) return undefined;

    const value = multiplyDecimals(written, amount.multiplier);
    if (value === undefined) return undefined;

    const negative = amount.negative || enclosed;

    return negative ? -value : value;
}

/** The number of an amount and what surrounds it. */
type AmountType = {
    number: string;
    negative: boolean;
    multiplier: number;
    marks: string[];
    /** The separator written before a dash for no cents, or `""`. */
    centsSeparator: string;
};

/**
 * The number in `text`, its sign, its currency marks and what its suffix
 * multiplies by, when only those surround it.
 */
function splitAmount(
    text: string,
    rules: NumberRulesType,
    locale: string,
): AmountType | undefined {
    const characters = [...text];
    const isDigit = (character: string): boolean => /\p{Nd}/u.test(character);
    let start = characters.findIndex(isDigit);
    if (start < 0) return undefined;

    const end =
        characters.length - [...characters].reverse().findIndex(isDigit);
    // `.5` starts with its decimal sign, but the dot of `Rs.5` or `B/.5` ends a
    // symbol.
    if (
        (characters[start - 1] === rules.decimal ||
            characters[start - 1] === ".") &&
        !/[\p{L}/]/u.test(characters[start - 2] ?? "")
    ) {
        start -= 1;
    }

    const before = characters.slice(0, start).join("");
    if (strayDot.test(before)) return undefined;

    const after = characters.slice(end).join("");
    // Asking the locale is slow, so it is left for a yen amount with a dash.
    const endsYen =
        /[¥￥]\s*$/u.test(before) &&
        yenEnd.test(after) &&
        !writesMinusLast(locale);
    const [dashed = "", centsSeparator = ""] =
        noCents.exec(after) ?? (endsYen ? yenEnd.exec(after) : null) ?? [];
    const suffix = dashed
        ? { multiplier: 1, rest: after.slice(dashed.length) }
        : splitSuffix(after, /[\p{L}\p{Sc}]/u.test(before), locale);
    if (suffix === undefined) return undefined;
    let signs = 0;
    let negative = false;
    let isMarkedBefore = false;
    const marks: string[] = [];
    for (const [position, side] of [before, suffix.rest].entries()) {
        let spaced = side;
        for (const sign of [rules.minus, "-", "−", "+"]) {
            if (!spaced.includes(sign)) continue;
            // `$5+` means 5 or more, which is no single amount.
            if (sign === "+" && position === 1) return undefined;
            spaced = spaced.replace(sign, "");
            signs += 1;
            negative = sign !== "+";
        }

        const words = spaced.trim().split(/\s+/);
        const mark = words.join("");
        if (mark.includes("¢")) return undefined;
        // Beside a currency before the number, letters after it are only a
        // currency when they are a code, so `₹10 L`, which is 10 lakh, is not
        // read as 10 because `L` is also the lempira.
        const isKnown =
            position === 1 && isMarkedBefore
                ? signsOnly.test(mark) ||
                  isCurrencyCode(mark) ||
                  (/\p{Sc}/u.test(mark) && isCurrencyMark(mark, locale))
                : words.every((word) => isCurrencyMark(word, locale)) ||
                  // A suffix before the number, as in `R M10`, does not join
                  // the word before it into a mark such as `RM`.
                  (readMoneyMultiplier(words.at(-1)!, locale) === undefined &&
                      isCurrencyMark(mark, locale));
        if (!isKnown) return undefined;
        isMarkedBefore = mark !== "";
        marks.push(mark);
    }

    if (signs > 1) return undefined;

    return {
        number: characters.slice(start, end).join(""),
        negative,
        multiplier: suffix.multiplier,
        marks,
        centsSeparator,
    };
}

/**
 * The number of `amount`, read with the separators `locale` writes its currency
 * with, or else with those of plain numbers.
 */
function readAmount(
    { number, multiplier, marks, centsSeparator }: AmountType,
    plainRules: NumberRulesType,
    locale: string,
): number | undefined {
    const currency = findCurrency(number, marks, locale);
    const moneyRules = readNumberRules(locale, currency) ?? plainRules;
    // The other separator of `1.000,-` must group digits, not end them.
    const other = { ".": ",", ",": "." }[centsSeparator];
    const isMisread =
        other !== undefined &&
        number.includes(other) &&
        (plainRules.decimal === other || moneyRules.decimal === other);
    if (isMisread) return undefined;

    const money = readLocalizedNumber(number, moneyRules);
    const plain = readLocalizedNumber(number, plainRules);
    if (money === undefined) return plain;
    // `€1.234` may be a group or three decimals: refuse rather than guess.
    const isAmbiguous =
        multiplier === 1 &&
        money !== 0 &&
        plain === multiplyDecimals(money, 1000) &&
        readFractionDigits(currency) < 3;

    return isAmbiguous ? undefined : money;
}

/**
 * The code of the currency whose separators an amount takes. Only the euro, the
 * Cape Verdean escudo and the currencies with three decimals are told apart;
 * the others are written alike, so they count as the US dollar.
 */
function findCurrency(number: string, marks: string[], locale: string): string {
    // The escudo of Cape Verde may stand where the decimal sign does.
    if (/\p{Nd}\$\p{Nd}/u.test(number)) return "CVE";

    for (const mark of marks) {
        if (/^(?:€|euros?)$/i.test(mark)) return "EUR";
        // No currency with three decimals is written as a sign alone, and
        // reading the symbols of every currency is slow the first time.
        if (signsOnly.test(mark)) continue;
        if (isCurrencyCode(mark)) return mark.toUpperCase();
        const currency = readSymbols(locale).get(mark.replaceAll(".", ""));
        if (currency !== undefined && readFractionDigits(currency) === 3) {
            return currency;
        }
    }

    return "USD";
}

/** How many decimal places amounts of `currency` have. */
function readFractionDigits(currency: string): number {
    return readCached(fractionDigits, currency, () => {
        const formatter = new Intl.NumberFormat("en", {
            style: "currency",
            currency,
        });

        return formatter.resolvedOptions().maximumFractionDigits ?? 2;
    });
}

/** Whether `locale` writes the minus sign after an amount, as `fy` does. */
function writesMinusLast(locale: string): boolean {
    const parts = new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "JPY",
    }).formatToParts(-1);

    return parts.at(-1)?.type === "minusSign";
}

/**
 * A compact suffix at the start of `tail`, and the text that follows it, or
 * `undefined` when `tail` may be read as a suffix or as a currency.
 */
function splitSuffix(
    tail: string,
    isMarkedBefore: boolean,
    locale: string,
): { multiplier: number; rest: string } | undefined {
    const none = { multiplier: 1, rest: tail };
    const trimmed = tail.trim();
    if (trimmed.length > 40 || !/^\p{L}/u.test(trimmed)) return none;
    // A `K` that stands apart, with no other mark, may be the Myanmar kyat.
    const isLoneK =
        !isMarkedBefore && /^\s/.test(tail) && /^K\.?$/.test(trimmed);
    if (isLoneK && writesKyatAfter(locale)) return none;

    const words = trimmed.split(/\s+/);
    // `KM` is the Bosnian mark, though Catalan writes `kM` for a suffix.
    if (words[0] === "KM") return none;
    // A suffix of several words, such as `lakh crore`, is tried first.
    for (let count = words.length; count > 0; count -= 1) {
        const multiplier = readMoneyMultiplier(
            words.slice(0, count).join(" "),
            locale,
        );
        if (multiplier !== undefined) {
            return { multiplier, rest: words.slice(count).join(" ") };
        }
    }

    // A currency may follow with no space, as in `1.2M€`, `5MUSD` or `3万円`.
    const attached = attachedSuffix.exec(trimmed)?.[0] ?? "";
    const multiplier = readMoneyMultiplier(attached, locale);
    if (multiplier !== undefined) {
        return { multiplier, rest: trimmed.slice(attached.length) };
    }

    // `1T$` is a thousand billion dollars, or one paʻanga, where the locale
    // writes `T` after a number.
    const word = /^([\p{L}\p{M}]+)\p{Sc}/u.exec(trimmed)?.[1];
    const isAmbiguous =
        word !== undefined && !/^\s/.test(tail) && isLocaleSuffix(word, locale);

    return isAmbiguous ? undefined : none;
}

/** Whether `locale` writes the kyat as a `K` after the number. */
function writesKyatAfter(locale: string): boolean {
    return (["symbol", "narrowSymbol"] as const).some((currencyDisplay) => {
        const parts = new Intl.NumberFormat(locale, {
            style: "currency",
            currency: "MMK",
            currencyDisplay,
        }).formatToParts(1);
        const symbol = parts.findIndex((part) => part.type === "currency");

        return (
            parts[symbol]?.value.replace(invisibleMarks, "") === "K" &&
            symbol > parts.findIndex((part) => part.type === "integer")
        );
    });
}

/** Whether `mark` is nothing, or a way of writing a currency. */
function isCurrencyMark(mark: string, locale: string): boolean {
    if (signsOnly.test(mark) || isCurrencyCode(mark)) return true;

    const bare = mark.replaceAll(".", "");

    return (
        commonCurrencyMarks.has(bare) ||
        readSymbols("en").has(bare) ||
        readSymbols(locale).has(bare)
    );
}

/** Whether `mark` is the code of a currency, in any letter case. */
function isCurrencyCode(mark: string): boolean {
    return (
        /^[A-Za-z]{3}$/.test(mark) &&
        Intl.supportedValuesOf("currency").includes(mark.toUpperCase())
    );
}

/** The symbols of every currency in `locale`, without dots or spaces. */
function readSymbols(locale: string): Map<string, string> {
    return readCached(localeSymbols, locale, () => {
        const symbols = new Map<string, string>();
        for (const currency of Intl.supportedValuesOf("currency")) {
            for (const currencyDisplay of ["symbol", "narrowSymbol"] as const) {
                const parts = new Intl.NumberFormat(locale, {
                    style: "currency",
                    currency,
                    currencyDisplay,
                }).formatToParts(1);
                const symbol = parts.find((part) => part.type === "currency");
                const written = (symbol?.value ?? "")
                    .replace(invisibleMarks, "")
                    .replace(/[\s.]/g, "");
                if (!symbols.has(written)) symbols.set(written, currency);
            }
        }

        return symbols;
    });
}
