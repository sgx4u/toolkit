import { isRealGregorianDay } from "../utils/gregorian.util.js";
import { instantFromWallTimeOrUndefined } from "../utils/iso.util.js";
import { typeError } from "../utils/error.util.js";
import { assertLocale, readNumericDateFormat } from "../utils/locale.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { ParseLocaleDateArgumentsType } from "./parse-locale-date.type.js";

/**
 * Parses a numeric date written the way the locale writes it.
 *
 * The order of day, month, and year and the digits are the ones `Intl`
 * writes for `locale` in the Gregorian calendar, so the text `Intl` writes
 * round trips, including Arabic-Indic digits, direction marks, and
 * suffixes such as the Bulgarian `г.`. Separators may be `/`, `.`, `-`, or
 * a space. Day and month may be one or two digits. The result is midnight
 * in `timeZone`. An impossible day returns `undefined`.
 *
 * @returns A new `Date`, or `undefined` when the text does not match.
 * @throws {@link TypeError} When `value` is not a string.
 * @throws {@link RangeError} When `locale` or `timeZone` is invalid.
 * @example
 * parseLocaleDate({ value: "11/26/2026", locale: "en-US", timeZone: "UTC" })?.toISOString(); // "2026-11-26T00:00:00.000Z"
 */
export function parseLocaleDate({
    value,
    timeZone,
    locale,
}: ParseLocaleDateArgumentsType): Date | undefined {
    if (typeof value !== "string") {
        throw typeError({
            functionName: "parseLocaleDate",
            argumentName: "value",
            requirement: "a string",
            value,
        });
    }

    assertLocale({ locale: locale, functionName: "parseLocaleDate" });
    const zone = resolveTimeZone({
        functionName: "parseLocaleDate",
        timeZone,
    });
    const { parts, numberingSystem } = readNumericDateFormat(locale);
    const digits = Array.from({ length: 10 }, (_, digit) =>
        new Intl.NumberFormat("en", { numberingSystem }).format(digit),
    );
    const groups = new RegExp(
        `^${separators}${parts.map((part, index) => partExpression({ part, edge: index === 0 || index === parts.length - 1, digits })).join("")}${separators}$`,
        "iu",
    ).exec(normalize({ text: value, digits }))?.groups;
    if (groups === undefined) return undefined;

    const year = Number(groups.year);
    const month = Number(groups.month);
    const day = Number(groups.day);
    if (year < 1000 || !isRealGregorianDay({ year, month, day })) {
        return undefined;
    }

    const instant = instantFromWallTimeOrUndefined({
        functionName: "parseLocaleDate",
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
    return instant === undefined ? undefined : new Date(instant);
}

const separators = "[\\s/.-]*";

/** @returns The expression for one part of the locale's date. */
function partExpression({
    part,
    edge,
    digits,
}: {
    part: Intl.DateTimeFormatPart;
    edge: boolean;
    digits: readonly string[];
}): string {
    if (part.type === "year") return "(?<year>\\d{4})";
    if (part.type === "month") return "(?<month>\\d{1,2})";
    if (part.type === "day") return "(?<day>\\d{1,2})";

    const text = normalize({ text: part.value, digits }).trim();
    if (/^[\s/.-]*$/u.test(text)) return edge ? "" : "[\\s/.-]+";

    const escaped = text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
    return edge ? `(?:${separators}${escaped})?` : escaped;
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
    let result = text.replace(/[‎‏؜]/gu, "").replace(/\s+/gu, " ");
    digits.forEach((digit, value) => {
        result = result.replaceAll(digit, String(value));
    });

    return result;
}
