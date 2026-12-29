import { isArgumentsObject } from "../utils/arguments.util.js";
import { cachedDateTimeFormat } from "../utils/date-time-format-cache.util.js";
import { isRealGregorianDay } from "../utils/gregorian.util.js";
import { dateFromWrittenWallTime } from "../utils/date-input.util.js";
import {
    isUsableLocale,
    readNumericDateFormats,
} from "../utils/locale.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { ParseLocaleDateArgumentsType } from "./parse-locale-date.type.js";

/**
 * Parses a numeric date written the way the locale writes it.
 *
 * The call takes the text itself or one arguments object. A locale whose
 * default calendar is not Gregorian, such as `th-TH` (Buddhist) or `fa-IR`
 * (Persian), gives `undefined`, because the year its users type is not a
 * Gregorian year; add `-u-ca-gregory` to the tag to read Gregorian text. The
 * same holds for a tag that asks for another calendar, and for the runtime's
 * default locale when `locale` is omitted. The order of day, month, and year
 * and the digits are the ones `Intl` writes for `locale` in the Gregorian
 * calendar, so the text `Intl` writes is read, including Arabic-Indic digits,
 * direction marks, and suffixes such as the Bulgarian `г.`. A few locales,
 * such as `mt`, `so` and `ug`, write another order of day and month with
 * two-digit numbers than without a leading zero. There, text that the two
 * orders read as different dates, such as `05/01/2026` in `mt`, gives
 * `undefined`, and text that only one order can read, such as `26/01/2026`,
 * is read. Separators may be `/`, `.`, `-`, or a space. Day and month may be
 * one or two digits. The year is exactly four digits and must be `1000`
 * through `9999`. Years 0 through 999 give `undefined`, whether written as
 * `0044` or `44`. An impossible day, text that does not match, an unusable
 * locale, or an unusable zone gives `undefined`. The result is midnight in
 * `timeZone`, using compatible disambiguation. A daylight-saving gap that
 * skips midnight moves forward to the first instant that exists. In
 * `America/Santiago`, September 8, 2024 is `2024-09-08T04:00:00.000Z`. A
 * repeated midnight keeps the earlier instant. A date on a day the zone
 * skipped whole, such as 2011-12-30 in `Pacific/Apia`, gives `undefined`.
 *
 * @example
 * parseLocaleDate({
 *     value: "11/26/2026",
 *     locale: "en-US",
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T00:00:00.000Z"
 * parseLocaleDate({
 *     value: "26/11/2026",
 *     locale: "en-GB",
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T00:00:00.000Z"
 * parseLocaleDate({
 *     value: "11/26/2026",
 *     locale: "en-US",
 *     timeZone: "Asia/Kolkata",
 * })?.toISOString(); // "2026-11-25T18:30:00.000Z"
 * parseLocaleDate({
 *     value: "26/11/2569",
 *     locale: "th-TH",
 *     timeZone: "UTC",
 * }); // undefined
 * parseLocaleDate({
 *     value: "26/11/2026",
 *     locale: "th-TH-u-ca-gregory",
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T00:00:00.000Z"
 * parseLocaleDate({
 *     value: "02/30/2026",
 *     locale: "en-US",
 *     timeZone: "UTC",
 * }); // undefined
 * parseLocaleDate({
 *     value: "05/01/2026",
 *     locale: "mt",
 *     timeZone: "UTC",
 * }); // undefined
 * @see {@link getLocaleDatePattern} Returns the pattern this parser follows.
 * @see {@link parseDateWithPattern} Parses an explicit pattern.
 * @see {@link parseIsoDate} Parses `YYYY-MM-DD`.
 */
export function parseLocaleDate(
    input: string | ParseLocaleDateArgumentsType,
): Date | undefined {
    const { value, timeZone, locale }: ParseLocaleDateArgumentsType =
        isArgumentsObject(input) ? input : { value: input };
    if (!isUsableLocale(locale)) return undefined;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    // A year typed in another calendar would be read as a Gregorian year.
    if (!writesGregorianDates(locale)) return undefined;

    const formats = readNumericDateFormats(locale);
    if (formats === undefined) return undefined;

    const fields = readOnlyDay({ value, formats });
    if (fields === undefined) return undefined;

    const { year, month, day } = fields;

    return dateFromWrittenWallTime({
        parts: {
            year,
            month,
            day,
            hour: 0,
            minute: 0,
            second: 0,
            millisecond: 0,
        },
        timeZone: zone,
        disambiguation: "compatible",
    });
}

/** Whether the calendar the locale uses by default, or asks for, is Gregorian. */
function writesGregorianDates(
    locale: string | readonly string[] | undefined,
): boolean {
    const calendar = cachedDateTimeFormat({
        locale,
        options: {},
    })?.resolvedOptions().calendar;

    return calendar === "gregory" || calendar === "iso8601";
}

/** Fields read from a locale numeric date. */
type LocaleDateFieldsType = {
    year: number;
    month: number;
    day: number;
};

/**
 * The one day the text names in the orders the locale writes.
 *
 * @returns The fields, or `undefined` when no order reads a real day or two orders read different ones.
 */
function readOnlyDay({
    value,
    formats,
}: {
    value: string;
    formats: NonNullable<ReturnType<typeof readNumericDateFormats>>;
}): LocaleDateFieldsType | undefined {
    const digitFormat = new Intl.NumberFormat("en", {
        numberingSystem: formats[0].numberingSystem,
    });
    const digits = Array.from({ length: 10 }, (_, digit) =>
        digitFormat.format(digit),
    );
    const text = normalize({ text: value, digits });

    let found: LocaleDateFieldsType | undefined;
    for (const { parts } of formats) {
        const fields = readLocaleDateFields({ text, parts, digits });
        if (
            fields === undefined ||
            fields.year < 1000 ||
            !isRealGregorianDay(fields)
        ) {
            continue;
        }
        if (
            found !== undefined &&
            (found.year !== fields.year ||
                found.month !== fields.month ||
                found.day !== fields.day)
        ) {
            return undefined;
        }

        found = fields;
    }

    return found;
}

/**
 * Reads day, month, and year from normalized text by walking the locale's
 * `Intl` parts.
 */
function readLocaleDateFields({
    text,
    parts,
    digits,
}: {
    text: string;
    parts: Intl.DateTimeFormatPart[];
    digits: readonly string[];
}): LocaleDateFieldsType | undefined {
    let index = skipSeparators(text, 0);
    let year: number | undefined;
    let month: number | undefined;
    let day: number | undefined;

    for (let partIndex = 0; partIndex < parts.length; partIndex += 1) {
        const part = parts[partIndex] as Intl.DateTimeFormatPart;
        const edge = partIndex === 0 || partIndex === parts.length - 1;
        if (
            part.type === "year" ||
            part.type === "month" ||
            part.type === "day"
        ) {
            const pattern = part.type === "year" ? /^\d{4}/ : /^\d{1,2}/;
            const number = pattern.exec(text.slice(index))?.[0];
            if (number === undefined) return undefined;

            if (part.type === "year") year = Number(number);
            if (part.type === "month") month = Number(number);
            if (part.type === "day") day = Number(number);
            index += number.length;
            continue;
        }

        const literal = normalize({ text: part.value, digits });
        if (isSeparatorRun(literal)) {
            if (!edge) {
                const next = skipSeparators(text, index);
                if (next === index) return undefined;
                index = next;
            }

            continue;
        }

        if (edge) {
            const afterSeparators = skipSeparators(text, index);
            if (text.startsWith(literal, afterSeparators)) {
                index = afterSeparators + literal.length;
            }

            continue;
        }

        if (!text.startsWith(literal, index)) return undefined;
        index += literal.length;
    }

    index = skipSeparators(text, index);
    if (
        index !== text.length ||
        year === undefined ||
        month === undefined ||
        day === undefined
    ) {
        return undefined;
    }

    return { year, month, day };
}

/** Skips `/`, `.`, `-`, and spaces. */
function skipSeparators(text: string, index: number): number {
    let cursor = index;
    while (cursor < text.length && isSeparator(text[cursor] as string)) {
        cursor += 1;
    }

    return cursor;
}

/** Whether `text` is empty or only separators. */
function isSeparatorRun(text: string): boolean {
    return skipSeparators(text, 0) === text.length;
}

/** Whether `character` is a date separator this parser accepts. */
function isSeparator(character: string): boolean {
    return "/.- ".includes(character);
}

/**
 * Writes the digits of the locale as Latin digits, drops direction marks,
 * and turns every kind of space into a plain one.
 */
function normalize({
    text,
    digits,
}: {
    text: string;
    digits: readonly string[];
}): string {
    const plain = text
        .replace(/[\u200E\u200F\u061C]/g, "")
        .replace(/\s+/g, " ")
        .trim();

    return digits.reduce(
        (result, digit, value) => result.replaceAll(digit, String(value)),
        plain,
    );
}
