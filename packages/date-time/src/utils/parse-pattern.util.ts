import type { DateInputType } from "../types/date-input.type.js";
import type { DisambiguationType } from "../types/options.type.js";
import type { DatePartsType } from "../types/time.type.js";
import { readNowInput } from "./date-input.util.js";
import { typeError } from "./error.util.js";
import type { PatternPieceType } from "./format-pattern.util.js";
import { readPattern } from "./format-pattern.util.js";
import {
    isRealGregorianDay,
    isoWeekdayNumber,
    type GregorianPartsType,
} from "./gregorian.util.js";
import { assertLocale } from "./locale.util.js";
import { dateFromWallTime } from "./iso.util.js";
import {
    readDateParts,
    resolveDisambiguation,
    resolveTimeZone,
} from "./time-zone.util.js";

/** Fields collected while parsing a pattern. */
type ParsedFieldsType = {
    year?: number;
    month?: number;
    day?: number;
    hour?: number;
    minute?: number;
    second?: number;
    millisecond?: number;
    hourClock?: "h12" | "h11";
    afternoon?: boolean;
    weekday?: number;
    beforeCommonEra?: boolean;
};

/** A name and the fields it sets. */
type NameLabelType = {
    text: string;
    fields: ParsedFieldsType;
};

/** One way a token can read the text at a position. */
type ReadType = { fields: ParsedFieldsType; nextIndex: number };

type LocaleType = string | readonly string[] | undefined;

const widths: Readonly<Record<string, readonly [number, number]>> = {
    y: [1, 6],
    yyyy: [4, 6],
    S: [1, 1],
    SS: [2, 2],
    SSS: [3, 3],
};

/**
 * Parses text with a pattern, for `parseDateWithPattern` and
 * `matchesDatePattern`.
 *
 * The arguments are checked before the text, so bad data never hides a
 * bad option.
 *
 * @param functionName - The public function the caller used.
 * @returns The date, or `undefined` when the text does not fit.
 * @throws {@link TypeError} When `value` or `pattern` is not a string.
 * @throws {@link RangeError} When the locale, zone, disambiguation, or a token is invalid.
 */
export function parseWithPattern({
    functionName,
    value,
    pattern,
    timeZone,
    locale,
    referenceDate,
    disambiguation,
}: {
    functionName: string;
    value: unknown;
    pattern: unknown;
    timeZone: string | undefined;
    locale: LocaleType;
    referenceDate: DateInputType | undefined;
    disambiguation: DisambiguationType | undefined;
}): Date | undefined {
    if (typeof value !== "string") {
        throw typeError({
            functionName,
            argumentName: "value",
            requirement: "a string",
            value,
        });
    }

    if (typeof pattern !== "string") {
        throw typeError({
            functionName,
            argumentName: "pattern",
            requirement: "a string",
            value: pattern,
        });
    }

    assertLocale({ locale, functionName });
    const zone = resolveTimeZone({ functionName, timeZone });
    const resolvedDisambiguation = resolveDisambiguation({
        value: disambiguation,
        functionName,
    });
    const pieces = readPattern({ pattern, functionName, forParsing: true });
    const referenceInstant = readNowInput({
        functionName,
        now: referenceDate,
        timeZone: zone,
    });
    if (referenceInstant === undefined) return undefined;

    const fields = parseNumericPattern({
        value,
        pieces,
        reference: readDateParts({
            epochMilliseconds: referenceInstant.getTime(),
            timeZone: zone,
        }),
        locale,
    });
    if (fields === undefined) return undefined;

    return dateFromWallTime({
        functionName,
        parts: fields,
        timeZone: zone,
        disambiguation: resolvedDisambiguation,
    });
}

/**
 * Parses text written by `formatDate` for the tokens it can read back.
 *
 * Quoted literals must match. A padded numeric token reads exactly its
 * width. An unpadded token reads one or two digits, and the parser tries
 * shorter reads when the longer one leaves the rest of the pattern
 * unmatched, so `Hmm` reads `930` as 9:30. Month names, weekday names,
 * eras, and day periods are matched against `Intl` for `locale`, ignoring
 * case. A name that is the same for two values, such as the narrow month
 * `J`, is not accepted. A field outside its range, a day that does not
 * exist, or a weekday name that disagrees with the calendar day returns
 * `undefined`.
 *
 * @param pieces - The pattern, read with `readPattern` for parsing.
 * @param reference - Fields used when the pattern omits them.
 * @param locale - The locale used for names. Omitted means the runtime locale.
 */
function parseNumericPattern({
    value,
    pieces,
    reference,
    locale,
}: {
    value: string;
    pieces: readonly PatternPieceType[];
    reference: DatePartsType;
    locale?: LocaleType;
}): GregorianPartsType | undefined {
    const found = matchPieces({
        pieces,
        pieceIndex: 0,
        value,
        index: 0,
        fields: {},
        labelsOf: labelCache(locale),
        failed: new Set(),
    });
    if (found === undefined) return undefined;

    const useZeroTime =
        found.year !== undefined ||
        found.month !== undefined ||
        found.day !== undefined;
    const year = found.year ?? reference.year;
    const month = found.month ?? reference.month;
    const day = found.day ?? reference.day;
    let hour = found.hour ?? (useZeroTime ? 0 : reference.hour);
    if (found.hourClock !== undefined && found.hour !== undefined) {
        const lowest = found.hourClock === "h12" ? 1 : 0;
        if (found.hour < lowest || found.hour > lowest + 11) return undefined;

        const hourOnClock = found.hour % 12;
        hour = found.afternoon ? hourOnClock + 12 : hourOnClock;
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
        found.weekday !== isoWeekdayNumber({ year, month, day })
    ) {
        return undefined;
    }

    return {
        year: found.beforeCommonEra && year > 0 ? 1 - year : year,
        month,
        day,
        hour,
        minute,
        second,
        millisecond,
    };
}

/** @returns The fields of the first way the rest of the pieces match. */
function matchPieces({
    pieces,
    pieceIndex,
    value,
    index,
    fields,
    labelsOf,
    failed,
}: {
    pieces: readonly PatternPieceType[];
    pieceIndex: number;
    value: string;
    index: number;
    fields: ParsedFieldsType;
    labelsOf: (token: string) => NameLabelType[];
    failed: Set<number>;
}): ParsedFieldsType | undefined {
    const piece = pieces[pieceIndex];
    if (piece === undefined) return index === value.length ? fields : undefined;

    // Whether the rest matches depends on where it starts, not on the fields.
    const key = pieceIndex * (value.length + 1) + index;
    if (failed.has(key)) return undefined;

    const matched = matchFrom({
        pieces,
        pieceIndex,
        value,
        index,
        fields,
        labelsOf,
        failed,
        piece,
    });
    if (matched === undefined) failed.add(key);

    return matched;
}

function matchFrom({
    pieces,
    pieceIndex,
    value,
    index,
    fields,
    labelsOf,
    failed,
    piece,
}: {
    pieces: readonly PatternPieceType[];
    pieceIndex: number;
    value: string;
    index: number;
    fields: ParsedFieldsType;
    labelsOf: (token: string) => NameLabelType[];
    failed: Set<number>;
    piece: PatternPieceType;
}): ParsedFieldsType | undefined {
    if (piece.kind === "literal") {
        if (!value.startsWith(piece.text, index)) return undefined;

        return matchPieces({
            pieces,
            pieceIndex: pieceIndex + 1,
            value,
            index: index + piece.text.length,
            fields,
            labelsOf,
            failed,
        });
    }

    for (const read of readToken({
        token: piece.token,
        value,
        index,
        labelsOf,
    })) {
        const matched = matchPieces({
            pieces,
            pieceIndex: pieceIndex + 1,
            value,
            index: read.nextIndex,
            fields: { ...fields, ...read.fields },
            labelsOf,
            failed,
        });
        if (matched !== undefined) return matched;
    }

    return undefined;
}

/** @returns Every way the token can read at `index`, longest first. */
function readToken({
    token,
    value,
    index,
    labelsOf,
}: {
    token: string;
    value: string;
    index: number;
    labelsOf: (token: string) => NameLabelType[];
}): ReadType[] {
    const labels = labelsOf(token);
    if (labels.length > 0) {
        const rest = value.slice(index).toLowerCase();
        return labels
            .filter(
                (label) =>
                    rest.startsWith(label.text.toLowerCase()) &&
                    labels.every(
                        (other) =>
                            other === label ||
                            other.text.toLowerCase() !==
                                label.text.toLowerCase(),
                    ),
            )
            .sort((first, second) => second.text.length - first.text.length)
            .map((label) => ({
                fields: label.fields,
                nextIndex: index + label.text.length,
            }));
    }

    const [minimum, maximum] = widths[token] ?? [token.length, 2];
    const signed = token === "y" || token === "yyyy";
    const negative = signed && value[index] === "-";
    const start = negative ? index + 1 : index;
    let end = start;
    while (
        end < value.length &&
        end - start < maximum &&
        isDigit(value.charAt(end))
    ) {
        end += 1;
    }

    // Four digits first, which keeps `yyyyMMdd` apart, then more, then fewer.
    const lengths: number[] = [];
    for (let length = end - start; length >= minimum; length -= 1) {
        lengths.push(length);
    }

    const rank = (length: number): number =>
        length >= 4 ? length - 4 : 100 - length;
    const reads: ReadType[] = [];
    for (const length of lengths.sort(
        (first, second) => rank(first) - rank(second),
    )) {
        const number = Number(value.slice(start, start + length));
        const fields = numberFields({
            token,
            number: negative ? -number : number,
        });
        if (fields !== undefined) {
            reads.push({ fields, nextIndex: start + length });
        }
    }

    return reads;
}

function numberFields({
    token,
    number,
}: {
    token: string;
    number: number;
}): ParsedFieldsType | undefined {
    switch (token[0]) {
        case "y":
            return { year: number };
        case "M":
        case "L":
            return { month: number };
        case "d":
            return { day: number };
        case "h":
            return { hour: number, hourClock: "h12" };
        case "K":
            return { hour: number, hourClock: "h11" };
        case "H":
            return { hour: number };
        case "k":
            return number < 1 || number > 24
                ? undefined
                : { hour: number % 24 };
        case "m":
            return { minute: number };
        case "s":
            return { second: number };
        default:
            return { millisecond: number * 10 ** (3 - token.length) };
    }
}

function isDigit(character: string): boolean {
    return character >= "0" && character <= "9";
}

/** @returns A function that builds the labels of a token once. */
function labelCache(locale: LocaleType): (token: string) => NameLabelType[] {
    const cache = new Map<string, NameLabelType[]>();
    return (token) => {
        let labels = cache.get(token);
        if (labels === undefined) {
            labels = nameLabels({ token, locale });
            cache.set(token, labels);
        }

        return labels;
    };
}

function nameLabels({
    token,
    locale,
}: {
    token: string;
    locale: LocaleType;
}): NameLabelType[] {
    if (token.startsWith("M") || token.startsWith("L")) {
        if (token.length < 3) return [];

        const formatter = nameFormatter({
            locale,
            options: {
                month:
                    token.length === 5
                        ? "narrow"
                        : token.length === 4
                          ? "long"
                          : "short",
            },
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

    if (token.startsWith("E")) {
        const formatter = nameFormatter({
            locale,
            options: {
                weekday:
                    token === "EEEE"
                        ? "long"
                        : token === "EEEEE"
                          ? "narrow"
                          : "short",
            },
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
        const formatter = nameFormatter({
            locale,
            options: { era: token === "G" ? "short" : "long" },
        });

        return [
            {
                text: partText({
                    formatter,
                    epochMilliseconds: Date.UTC(2000, 0, 1),
                    type: "era",
                }),
                fields: {},
            },
            {
                text: partText({
                    formatter,
                    // `Date.UTC` reads years 0 through 99 as 1900 through 1999.
                    epochMilliseconds: Date.UTC(-100, 0, 1),
                    type: "era",
                }),
                fields: { beforeCommonEra: true },
            },
        ];
    }

    if (token === "a") {
        const formatter = nameFormatter({
            locale,
            options: { hour: "numeric", hourCycle: "h12" },
        });

        return [9, 15].map((hour) => ({
            text: partText({
                formatter,
                epochMilliseconds: Date.UTC(2000, 0, 1, hour),
                type: "dayPeriod",
            }),
            fields: { afternoon: hour > 12 },
        }));
    }

    return [];
}

function nameFormatter({
    locale,
    options,
}: {
    locale: LocaleType;
    options: Intl.DateTimeFormatOptions;
}): Intl.DateTimeFormat {
    return new Intl.DateTimeFormat(locale, {
        ...options,
        calendar: "gregory",
        timeZone: "UTC",
    });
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
