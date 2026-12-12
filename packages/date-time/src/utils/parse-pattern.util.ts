import type { DatePartsType } from "../types/time.type.js";
import { readPattern } from "./format-pattern.util.js";
import {
    isRealGregorianDay,
    ISOWeekdayNumber,
    type GregorianPartsType,
} from "./gregorian.util.js";

/** Fields collected while parsing a pattern. */
type ParsedFieldsType = {
    year?: number;
    month?: number;
    day?: number;
    hour?: number;
    minute?: number;
    second?: number;
    millisecond?: number;
    hourOn12HourClock?: boolean;
    afternoon?: boolean;
    weekday?: number;
    beforeCommonEra?: boolean;
};

/**
 * Parses text written by `formatDate` for numeric patterns.
 *
 * Quoted literals must match. Padded numeric tokens read their width.
 * Unpadded tokens read one or more digits. Month names, weekday names,
 * eras, and day periods are matched against `Intl` for `locale`, ignoring
 * case. A field outside its range, a day that does not exist, or a weekday
 * name that disagrees with the calendar day returns `undefined`.
 *
 * @param reference - Fields used when the pattern omits them.
 * @param dateFieldPresent - When true, omitted time fields become zero.
 * @param locale - The locale used for names. Omitted means the runtime locale.
 */
export function parseNumericPattern({
    value,
    pattern,
    reference,
    dateFieldPresent,
    locale,
    functionName,
}: {
    functionName: string;
    value: string;
    pattern: string;
    reference: DatePartsType;
    dateFieldPresent: boolean;
    locale?: string | readonly string[] | undefined;
}): GregorianPartsType | undefined {
    const pieces = readPattern({
        pattern: pattern,
        functionName: functionName,
    });
    const found: ParsedFieldsType = {};
    let index = 0;
    let sawDate = false;
    for (const piece of pieces) {
        if (piece.kind === "literal") {
            if (!value.startsWith(piece.text, index)) return undefined;

            index += piece.text.length;
            continue;
        }

        const read =
            readNumericToken({ token: piece.token, value, index }) ??
            readNameToken({ token: piece.token, value, index, locale });
        if (read === undefined) return undefined;

        Object.assign(found, read.fields);
        if (
            read.fields.year !== undefined ||
            read.fields.month !== undefined ||
            read.fields.day !== undefined
        ) {
            sawDate = true;
        }
        index = read.nextIndex;
    }

    if (index !== value.length) return undefined;

    const useZeroTime = dateFieldPresent && sawDate;
    const year = found.year ?? reference.year;
    const month = found.month ?? reference.month;
    const day = found.day ?? reference.day;
    let hour = found.hour ?? (useZeroTime ? 0 : reference.hour);
    if (found.hourOn12HourClock && found.hour !== undefined) {
        if (found.hour < 1 || found.hour > 12) return undefined;

        const hour12 = found.hour % 12;
        hour = found.afternoon ? hour12 + 12 : hour12;
    }

    const minute = found.minute ?? (useZeroTime ? 0 : reference.minute);
    const second = found.second ?? (useZeroTime ? 0 : reference.second);
    const millisecond =
        found.millisecond ?? (useZeroTime ? 0 : reference.millisecond);
    if (
        month < 1 ||
        month > 12 ||
        hour > 23 ||
        minute > 59 ||
        second > 59 ||
        millisecond > 999 ||
        !isRealGregorianDay({ year, month, day })
    ) {
        return undefined;
    }

    if (
        found.weekday !== undefined &&
        found.weekday !== ISOWeekdayNumber({ year, month, day })
    ) {
        return undefined;
    }

    const resolvedYear = found.beforeCommonEra && year > 0 ? 1 - year : year;
    return {
        year: resolvedYear,
        month,
        day,
        hour,
        minute,
        second,
        millisecond,
    };
}

/**
 * @returns The fields and the next index, or `undefined` when the token is not numeric here.
 */
function readNumericToken({
    token,
    value,
    index,
}: {
    token: string;
    value: string;
    index: number;
}): { fields: ParsedFieldsType; nextIndex: number } | undefined {
    const width = paddedWidth(token);
    const digits =
        width === undefined
            ? readDigits({ value, index, minimum: 1, maximum: 4 })
            : readDigits({ value, index, minimum: width, maximum: width });
    if (digits === undefined) return undefined;

    const number = Number(digits.text);
    const fields: ParsedFieldsType = {};
    if (
        token === "yyyy" ||
        token === "y" ||
        token === "YYYY" ||
        token === "Y"
    ) {
        fields.year = number;
    } else if (token === "yy") {
        fields.year = 2000 + number;
    } else if (
        token === "M" ||
        token === "MM" ||
        token === "L" ||
        token === "LL"
    ) {
        fields.month = number;
    } else if (token === "d" || token === "dd") {
        fields.day = number;
    } else if (
        token === "h" ||
        token === "hh" ||
        token === "K" ||
        token === "KK"
    ) {
        fields.hour = number;
        fields.hourOn12HourClock = true;
    } else if (
        token === "H" ||
        token === "HH" ||
        token === "k" ||
        token === "kk"
    ) {
        if (token.startsWith("k") && (number < 1 || number > 24)) {
            return undefined;
        }

        fields.hour = token.startsWith("k") && number === 24 ? 0 : number;
    } else if (token === "m" || token === "mm") {
        fields.minute = number;
    } else if (token === "s" || token === "ss") {
        fields.second = number;
    } else if (token === "S") {
        fields.millisecond = number * 100;
    } else if (token === "SS") {
        fields.millisecond = number * 10;
    } else if (token === "SSS") {
        fields.millisecond = number;
    } else {
        return undefined;
    }

    return { fields, nextIndex: digits.nextIndex };
}

/**
 * @param token - A name token such as `MMMM`, `EEEE`, `G`, or `a`.
 * @returns The fields and the next index, or `undefined` when the token is not a name here.
 */
function readNameToken({
    token,
    value,
    index,
    locale,
}: {
    token: string;
    value: string;
    index: number;
    locale: string | readonly string[] | undefined;
}): { fields: ParsedFieldsType; nextIndex: number } | undefined {
    const labels = nameLabels({ token, locale });
    const rest = value.slice(index);
    const match = labels
        .filter((label) =>
            rest.toLowerCase().startsWith(label.text.toLowerCase()),
        )
        .sort((first, second) => second.text.length - first.text.length)[0];
    if (match === undefined) return undefined;

    return { fields: match.fields, nextIndex: index + match.text.length };
}

/**
 * @returns The fixed digit width, or `undefined` when the token is unpadded.
 */
function paddedWidth(token: string): number | undefined {
    if (token === "yyyy" || token === "YYYY") return 4;
    if (token === "SSS" || token === "DDD") return 3;
    if (token.length >= 2 && token !== "Y" && token !== "y") {
        return token.length === 2 ? 2 : undefined;
    }

    return undefined;
}

/** @returns The digits and the next index. */
function readDigits({
    value,
    index,
    minimum,
    maximum,
}: {
    value: string;
    index: number;
    minimum: number;
    maximum: number;
}): { text: string; nextIndex: number } | undefined {
    let end = index;
    while (
        end < value.length &&
        end - index < maximum &&
        isDigit(value[end] as string)
    ) {
        end += 1;
    }

    if (end - index < minimum) return undefined;

    return { text: value.slice(index, end), nextIndex: end };
}

function nameLabels({
    token,
    locale,
}: {
    token: string;
    locale: string | readonly string[] | undefined;
}): NameLabelType[] {
    if (
        token === "MMM" ||
        token === "MMMM" ||
        token === "MMMMM" ||
        token === "LLL" ||
        token === "LLLL" ||
        token === "LLLLL"
    ) {
        const width =
            token.endsWith("MMMMM") || token.endsWith("LLLLL")
                ? "narrow"
                : token.length >= 4
                  ? "long"
                  : "short";

        const formatter = new Intl.DateTimeFormat(locale, {
            month: width,
            timeZone: "UTC",
        });

        return numberedLabels({
            count: 12,
            textAt: (month) =>
                partText({
                    formatter,
                    epochMilliseconds: Date.UTC(2000, month - 1, 15),
                    type: "month",
                }),
            fieldsAt: (month) => ({ month }),
        });
    }

    if (
        token === "E" ||
        token === "EEE" ||
        token === "EEEE" ||
        token === "EEEEE"
    ) {
        const width =
            token === "EEEE" ? "long" : token === "EEEEE" ? "narrow" : "short";
        const formatter = new Intl.DateTimeFormat(locale, {
            weekday: width,
            timeZone: "UTC",
        });

        return numberedLabels({
            count: 7,
            textAt: (weekday) =>
                partText({
                    formatter,
                    epochMilliseconds: Date.UTC(2000, 0, 2 + weekday),
                    type: "weekday",
                }),
            fieldsAt: (weekday) => ({ weekday }),
        });
    }

    if (token === "G" || token === "GGGG") {
        const style = token === "G" ? "short" : "long";
        const common = formatPart({
            epochMilliseconds: Date.UTC(2000, 0, 1),
            locale,
            options: { era: style },
            type: "era",
        });
        const before = formatPart({
            // `Date.UTC` reads years 0 through 99 as 1900 through 1999.
            epochMilliseconds: Date.UTC(-100, 0, 1),
            locale,
            options: { era: style },
            type: "era",
        });

        return [
            { text: common, fields: {} },
            { text: before, fields: { beforeCommonEra: true } },
        ];
    }

    if (token === "a") {
        const morning = formatPart({
            epochMilliseconds: Date.UTC(2000, 0, 1, 9),
            locale,
            options: { hour: "numeric", hourCycle: "h12" },
            type: "dayPeriod",
        });
        const evening = formatPart({
            epochMilliseconds: Date.UTC(2000, 0, 1, 15),
            locale,
            options: { hour: "numeric", hourCycle: "h12" },
            type: "dayPeriod",
        });

        return [
            { text: morning, fields: { afternoon: false } },
            { text: evening, fields: { afternoon: true } },
        ];
    }

    return [];
}

/** A name and the fields it sets. */
type NameLabelType = {
    text: string;
    fields: ParsedFieldsType;
};

/** @returns `true` when it is `0` through `9`. */
function isDigit(character: string): boolean {
    return character >= "0" && character <= "9";
}

/** @param count - How many labels to build, starting at 1. */
function numberedLabels({
    count,
    textAt,
    fieldsAt,
}: {
    count: number;
    textAt: (number: number) => string;
    fieldsAt: (number: number) => ParsedFieldsType;
}): NameLabelType[] {
    const labels: NameLabelType[] = [];
    for (let number = 1; number <= count; number += 1) {
        labels.push({ text: textAt(number), fields: fieldsAt(number) });
    }

    return labels;
}

function formatPart({
    epochMilliseconds,
    locale,
    options,
    type,
}: {
    epochMilliseconds: number;
    locale: string | readonly string[] | undefined;
    options: Intl.DateTimeFormatOptions;
    type: Intl.DateTimeFormatPartTypes;
}): string {
    return partText({
        formatter: new Intl.DateTimeFormat(locale, {
            ...options,
            timeZone: "UTC",
        }),
        epochMilliseconds,
        type,
    });
}

function partText({
    formatter,
    epochMilliseconds,
    type,
}: {
    formatter: Intl.DateTimeFormat;
    epochMilliseconds: number;
    type: Intl.DateTimeFormatPartTypes;
}): string {
    return (
        formatter
            .formatToParts(new Date(epochMilliseconds))
            .find((part) => part.type === type) as Intl.DateTimeFormatPart
    ).value;
}
