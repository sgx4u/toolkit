import type { DatePartsType } from "../types/time.type.js";
import { cachedDateTimeFormat } from "./date-time-format-cache.util.js";
import type { OffsetTextStyleType } from "./offset-text.util.js";
import { createMonthNamer } from "./month-name.util.js";
import type { MonthNameWidthType } from "./month-name.util.js";
import { formatOffsetText } from "./offset-text.util.js";
import { dayOfYear, firstDayOfLocaleWeek, isoWeekOfDate } from "./week.util.js";

/** Tokens `formatDate` writes and `parseDateWithPattern` reads back. */
const parsableTokens = /* @__PURE__ */ new Set([
    "G",
    "GGGG",
    "y",
    "yyyy",
    "M",
    "MM",
    "MMM",
    "MMMM",
    "MMMMM",
    "L",
    "LL",
    "LLL",
    "LLLL",
    "d",
    "dd",
    "E",
    "EEE",
    "EEEE",
    "EEEEE",
    "a",
    "h",
    "hh",
    "H",
    "HH",
    "K",
    "KK",
    "k",
    "kk",
    "m",
    "mm",
    "s",
    "ss",
    "S",
    "SS",
    "SSS",
]);

/** Tokens `formatDate` writes but cannot be read back. */
const writeOnlyTokens = /* @__PURE__ */ new Set([
    "yy",
    "Y",
    "YYYY",
    "Q",
    "QQ",
    "QQQ",
    "QQQQ",
    "w",
    "ww",
    "D",
    "DDD",
    "e",
    "ee",
    "X",
    "XX",
    "XXX",
    "x",
    "xx",
    "xxx",
    "O",
    "OOOO",
    "z",
    "zzzz",
    "VV",
]);

const monthNameWidths = ["short", "long", "narrow"] as const;

const offsetStyles = ["hours", "basic", "extended"] as const;

/** Tokens that come straight from one `Intl` part. */
const intlTokens: Readonly<
    Record<
        string,
        {
            fields: Intl.DateTimeFormatOptions;
            partType: Intl.DateTimeFormatPartTypes;
        }
    >
> = {
    G: { fields: { era: "short" }, partType: "era" },
    GGGG: { fields: { era: "long" }, partType: "era" },
    E: { fields: { weekday: "short" }, partType: "weekday" },
    EEE: { fields: { weekday: "short" }, partType: "weekday" },
    EEEE: { fields: { weekday: "long" }, partType: "weekday" },
    EEEEE: { fields: { weekday: "narrow" }, partType: "weekday" },
    a: {
        fields: { hour: "numeric", hourCycle: "h12" },
        partType: "dayPeriod",
    },
    O: { fields: { timeZoneName: "shortOffset" }, partType: "timeZoneName" },
    OOOO: { fields: { timeZoneName: "longOffset" }, partType: "timeZoneName" },
    z: { fields: { timeZoneName: "short" }, partType: "timeZoneName" },
    zzzz: { fields: { timeZoneName: "long" }, partType: "timeZoneName" },
};

/** One piece of a format pattern. */
export type PatternPieceType =
    { kind: "literal"; text: string } | { kind: "field"; token: string };

/**
 * Formats wall-clock fields with a pattern.
 *
 * Numeric fields use Latin digits. Names come from `Intl` for `locale`.
 */
export function formatWithPattern({
    parts,
    pieces,
    locale,
    timeZone,
    instant,
}: {
    parts: DatePartsType;
    pieces: readonly PatternPieceType[];
    locale: string | readonly string[] | undefined;
    timeZone: string;
    instant: number;
}): string {
    let text = "";
    const yearOfEra = pieces.some(
        (piece) =>
            piece.kind === "field" &&
            (piece.token === "G" || piece.token === "GGGG"),
    );
    for (const piece of pieces) {
        text +=
            piece.kind === "literal"
                ? piece.text
                : formatToken({
                      token: piece.token,
                      parts,
                      locale,
                      timeZone,
                      instant,
                      yearOfEra,
                  });
    }

    return text;
}

/**
 * Splits a pattern into literals and field tokens.
 *
 * Text inside single quotes is literal. `''` is one quote, inside quoted
 * text or outside it. A run of the same ASCII letter must be a supported
 * token. When the pattern is for parsing, a token that can only be written
 * is not supported either.
 *
 * @returns The pieces, or `undefined` when a letter run is not a supported token.
 */
export function readPattern({
    pattern,
    forParsing,
}: {
    pattern: string;
    forParsing: boolean;
}): PatternPieceType[] | undefined {
    const pieces: PatternPieceType[] = [];
    let index = 0;
    while (index < pattern.length) {
        const character = pattern[index] as string;
        if (character === "'") {
            const literal = readLiteral({ pattern, index });
            pieces.push({ kind: "literal", text: literal.text });
            index = literal.nextIndex;
            continue;
        }

        if (isAsciiLetter(character)) {
            let end = index + 1;
            while (end < pattern.length && pattern[end] === character) {
                end += 1;
            }

            const token = pattern.slice(index, end);
            if (
                !parsableTokens.has(token) &&
                (forParsing || !writeOnlyTokens.has(token))
            ) {
                return undefined;
            }

            pieces.push({ kind: "field", token });
            index = end;
            continue;
        }

        let end = index + 1;
        while (
            end < pattern.length &&
            pattern[end] !== "'" &&
            !isAsciiLetter(pattern[end] as string)
        ) {
            end += 1;
        }

        pieces.push({ kind: "literal", text: pattern.slice(index, end) });
        index = end;
    }

    return pieces;
}

/** The text of one field token. */
function formatToken({
    token,
    parts,
    locale,
    timeZone,
    instant,
    yearOfEra,
}: {
    token: string;
    parts: DatePartsType;
    locale: string | readonly string[] | undefined;
    timeZone: string;
    instant: number;
    yearOfEra: boolean;
}): string {
    if (isMonthNameToken(token)) {
        return monthTokenNamer({ token, locale, timeZone })?.(instant) ?? "";
    }

    const intlToken = intlTokens[token];
    if (intlToken !== undefined) {
        return intlPart({
            instant,
            locale,
            timeZone,
            fields: intlToken.fields,
            partType: intlToken.partType,
        });
    }

    const quarter = (Math.floor((parts.month - 1) / 3) + 1) as 1 | 2 | 3 | 4;
    const year = yearOfEra && parts.year < 1 ? 1 - parts.year : parts.year;

    switch (token) {
        case "y":
            return String(year);
        case "yy":
            return pad({ value: Math.abs(year) % 100, width: 2 });
        case "yyyy":
            return pad({ value: year, width: 4 });
        case "Y":
        case "YYYY": {
            const weekYear = isoWeekOfDate(parts).weekYear;

            return token === "Y"
                ? String(weekYear)
                : pad({ value: weekYear, width: 4 });
        }
        case "Q":
            return String(quarter);
        case "QQ":
            return pad({ value: quarter, width: 2 });
        case "QQQ":
            return `Q${String(quarter)}`;
        case "QQQQ":
            return `${["1st", "2nd", "3rd", "4th"][quarter - 1]} quarter`;
        case "M":
        case "L":
            return String(parts.month);
        case "MM":
        case "LL":
            return pad({ value: parts.month, width: 2 });
        case "w":
        case "ww":
            return clock({
                value: isoWeekOfDate(parts).week,
                width: token.length,
            });
        case "d":
        case "dd":
            return clock({ value: parts.day, width: token.length });
        case "D":
            return String(dayOfYear(parts));
        case "DDD":
            return pad({ value: dayOfYear(parts), width: 3 });
        case "e":
        case "ee":
            return clock({
                value: localWeekday({ parts, locale }),
                width: token.length,
            });
        case "h":
        case "hh":
            return clock({ value: hour12(parts.hour), width: token.length });
        case "H":
        case "HH":
            return clock({ value: parts.hour, width: token.length });
        case "K":
        case "KK":
            return clock({ value: parts.hour % 12, width: token.length });
        case "k":
        case "kk":
            return clock({
                value: parts.hour === 0 ? 24 : parts.hour,
                width: token.length,
            });
        case "m":
        case "mm":
            return clock({ value: parts.minute, width: token.length });
        case "s":
        case "ss":
            return clock({ value: parts.second, width: token.length });
        case "S":
            return String(Math.floor(parts.millisecond / 100));
        case "SS":
            return pad({ value: Math.floor(parts.millisecond / 10), width: 2 });
        case "SSS":
            return pad({ value: parts.millisecond, width: 3 });
        case "X":
        case "XX":
        case "XXX":
        case "x":
        case "xx":
        case "xxx":
            return formatOffsetText({
                offsetMinutes: Math.round(parts.offsetMinutes),
                style: offsetStyles[token.length - 1] as OffsetTextStyleType,
                useZuluForZero: token.startsWith("X"),
            });
        default:
            // `readPattern` only passes supported tokens, so this is "VV".
            return timeZone;
    }
}

/** Whether a token is a month name: `MMM` or `LLL`, or longer. */
export function isMonthNameToken(token: string): boolean {
    return token.length >= 3 && (token[0] === "M" || token[0] === "L");
}

/**
 * Names months the way a token asks: `M` inside a date and `L` on its own.
 */
export function monthTokenNamer({
    token,
    locale,
    timeZone,
}: {
    token: string;
    locale: string | readonly string[] | undefined;
    timeZone: string;
}): ((instant: number) => string) | undefined {
    return createMonthNamer({
        locale,
        timeZone,
        width: monthNameWidths[token.length - 3] as MonthNameWidthType,
        context: token.startsWith("M") ? "format" : "standalone",
    });
}

/**
 * Reads quoted text, or the one quote that `''` stands for.
 */
function readLiteral({ pattern, index }: { pattern: string; index: number }): {
    text: string;
    nextIndex: number;
} {
    if (pattern[index + 1] === "'") return { text: "'", nextIndex: index + 2 };

    let text = "";
    let cursor = index + 1;
    while (cursor < pattern.length) {
        if (pattern[cursor] === "'") {
            if (pattern[cursor + 1] === "'") {
                text += "'";
                cursor += 2;
                continue;
            }

            return { text, nextIndex: cursor + 1 };
        }

        text += pattern[cursor];
        cursor += 1;
    }

    return { text, nextIndex: cursor };
}

/** Whether `character` is `A`–`Z` or `a`–`z`. */
function isAsciiLetter(character: string): boolean {
    return /^[A-Za-z]$/.test(character);
}

/**
 * @returns The localized text of the requested part, or an empty string when `Intl` rejects the locale or the zone.
 */
function intlPart({
    instant,
    locale,
    timeZone,
    fields,
    partType,
}: {
    instant: number;
    locale: string | readonly string[] | undefined;
    timeZone: string;
    fields: Intl.DateTimeFormatOptions;
    partType: Intl.DateTimeFormatPartTypes;
}): string {
    const formatter = cachedDateTimeFormat({
        locale,
        options: { ...fields, calendar: "gregory", timeZone },
    });
    if (formatter === undefined) return "";

    return (
        formatter
            .formatToParts(instant)
            .find((item) => item.type === partType) as Intl.DateTimeFormatPart
    ).value;
}

/**
 * @returns Latin digits padded with zeros.
 */
function pad({ value, width }: { value: number; width: number }): string {
    const text = String(Math.abs(Math.trunc(value))).padStart(width, "0");

    return value < 0 ? `-${text}` : text;
}

/**
 * @returns Latin digits.
 */
function clock({ value, width }: { value: number; width: number }): string {
    return width === 1 ? String(value) : pad({ value, width: 2 });
}

/** The weekday from 1 through 7, counted from the first day of the locale's week. */
function localWeekday({
    parts,
    locale,
}: {
    parts: DatePartsType;
    locale: string | readonly string[] | undefined;
}): number {
    const tag = typeof locale === "string" ? locale : locale?.[0];
    const firstDay = firstDayOfLocaleWeek(tag);

    return ((parts.weekday - firstDay + 7) % 7) + 1;
}

/**
 * @returns The 1 through 12 hour used by `h`.
 */
function hour12(hour: number): number {
    const remainder = hour % 12;

    return remainder === 0 ? 12 : remainder;
}
