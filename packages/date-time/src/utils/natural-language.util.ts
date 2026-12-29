import { MILLISECONDS_PER_CLOCK_UNIT } from "../constants/time.constant.js";
import type { DurationType } from "../types/duration.type.js";
import { addDurationToInstant } from "./arithmetic.util.js";
import { dateFromInstant } from "./date-input.util.js";
import { longMonthNames, longWeekdayNames } from "./english-names.util.js";
import {
    addGregorianDays,
    addGregorianMonths,
    gregorianDayNumber,
    isRealGregorianDay,
    isoWeekdayNumber,
} from "./gregorian.util.js";
import { parseCalendarText } from "./date-string.util.js";
import {
    continuesDayList,
    isClockOnly,
    isPartOfLongerPhrase,
    isRepeatedDay,
    isSinceOpenDay,
    joinsRangeEnds,
    linksClockToDay,
} from "./longer-phrase.util.js";
import { instantFromWallTime, readDateParts } from "./time-zone.util.js";
import { startOfCivilDay } from "./wall-time.util.js";

const weekdays = /* @__PURE__ */ (() =>
    longWeekdayNames.map((name) => name.toLowerCase()))();
const months = /* @__PURE__ */ (() =>
    longMonthNames.map((name) => name.toLowerCase()))();

/** The numbers that a length may have as a word, from 1. */
const countWords = [
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
];

/** A number written as a word, before a unit of time. */
const countWord = /* @__PURE__ */ (() =>
    new RegExp(
        `\\b(?:${countWords.join("|")})(?= (?:day|week|month|year|hour|hr|minute|min)s?\\b)`,
        "g",
    ))();

/** A start of a phrase that takes more than its first word to tell. */
const relativeStarter = /* @__PURE__ */ (() =>
    new RegExp(
        `^(?:(?:the\\s+)?day\\s+(?:after|before)|(?:${countWords.join("|")})\\s+(?:day|week|month|year|hour|hr|minute|min)s?)\\b`,
        "i",
    ))();

/** The duration field of each unit of time. */
const durationUnits = {
    day: "days",
    week: "weeks",
    month: "months",
    year: "years",
    hour: "hours",
    hr: "hours",
    minute: "minutes",
    min: "minutes",
} as const;

const weekdayNames = /* @__PURE__ */ (() => weekdays.join("|"))();
const monthNames = /* @__PURE__ */ (() =>
    [...months, ...months.map((name) => name.slice(0, 3))].join("|"))();
const weekdayShortNames = [
    "mon",
    "tue",
    "tues",
    "wed",
    "thu",
    "thur",
    "thurs",
    "fri",
    "sat",
    "sun",
];

/** The words that a date phrase may start with, besides a name or a number. */
const starterWords = [
    "now",
    "today",
    "tomorrow",
    "yesterday",
    "tonight",
    "next",
    "this",
    "last",
    "in",
    "a",
    "an",
    "from",
    "half",
    "at",
    "noon",
    "midnight",
];

/** How many months each period has. */
const periodMonths = { month: 1, quarter: 3, year: 12 } as const;

/** A month name in a phrase, `Sept` included. */
const monthWord = /* @__PURE__ */ (() => `(?:${monthNames}|sept)`)();

/** The short names that a full stop may close without ending a sentence. */
const shortNames = /* @__PURE__ */ (() =>
    [
        ...months
            .filter((name) => name !== "may")
            .map((name) => name.slice(0, 3)),
        "sept",
        ...weekdayShortNames,
        "hrs?",
        "mins?",
        String.raw`[ap]\.m`,
    ].join("|"))();

/**
 * Where two sentences or clauses meet, so no date phrase goes on: a full stop
 * before a space, unless it closes a short name, a blank line, a comma after
 * `next`, `last`, `this` or `in`, and a comma between a month and a day
 * number that no date is written with, as in `In May, 5 people`.
 */
const sentenceBreak = /* @__PURE__ */ (() =>
    new RegExp(
        [
            String.raw`(?<!\b(?:${shortNames}))\.(?=\s)`,
            String.raw`\n[^\S\n]*\n`,
            String.raw`\b(?:next|last|this|in),`,
            // A clock may follow a month, as in `3 June, 5pm`.
            String.raw`\b${monthWord}\.?,\s*\d{1,2}(?![\d:]| ?[ap]\.?m)`,
            String.raw`(?<![\d:])\d{1,2}(?:st|nd|rd|th)?,\s*${monthWord}\b`,
        ].join("|"),
        "i",
    ))();

/** A weekday written before the date that it names. */
const weekdayBeforeDate = /* @__PURE__ */ (() =>
    new RegExp(
        `^(?:(?:this|next|last) )?(?:${weekdayNames}|${weekdayShortNames.join("|")}) (?:the )?(?=\\d|(?:${monthNames}|sept) \\d)`,
    ))();

/** A short weekday after a word that shows it is a day, as in `next fri`. */
const shortWeekday = /* @__PURE__ */ (() =>
    new RegExp(
        `\\b(this|next|last|on) (${weekdayShortNames.join("|")})\\b`,
        "g",
    ))();
const onWeekday = /* @__PURE__ */ (() =>
    new RegExp(`^on (?=(?:${weekdayNames})\\b)`))();

/** `Fri` in a text, which is a day only after `on`. */
const startsWithShortWeekday = /* @__PURE__ */ (() =>
    new RegExp(`^(?:${weekdayShortNames.join("|")})\\b`, "i"))();

/** A length, or a number of weekdays, that is counted from what follows. */
const lengthBefore = /* @__PURE__ */ (() =>
    new RegExp(
        `\\b(?:(?:day|weekday|week|fortnight|month|year|hour|hr|minute|min|half)s?|(?:${weekdayNames})s)\\s+(?:after|before|from)\\s+$`,
        "i",
    ))();

/** `I last sat` or `in this sun`, which are no weekdays in small letters. */
const satOrSunWord = /\b(?:[Tt]his|[Nn]ext|[Ll]ast|[Oo]n) (?:sat|sun)\b(?! \d)/;

/** One clock of a range. */
const clockSource = /* @__PURE__ */ (() =>
    String.raw`(?:noon|midnight|\d{1,2}(?::\d\d)?(?: ?[ap]m)?)`)();

/** Two clocks with a dash, `to` or `until` between them, and the day around them. */
const clockRange = /* @__PURE__ */ (() =>
    new RegExp(
        `^(?:(.+?) )??(?:at |from )?(${clockSource})(?: ?- ?| to | until | till )(${clockSource})(?: (?:on )?(.+))?$`,
    ))();

/** Longest English date phrase the finder tries, in characters. */
const maximumPhraseLength = 80;

/** What every phrase is read against. */
type ContextType = {
    now: number;
    timeZone: string;
    preferFuture: boolean;
    /** Whether ranges that only name a period, such as `2025`, are read. */
    readsPeriods?: boolean;
};

/** A civil day, with no zone. */
type DayType = { year: number; month: number; day: number };

/** A clock time that followed a date phrase. */
type ClockType = {
    hour: number;
    minute: number;
    second: number;
    millisecond: number;
};

/** A phrase as instants: the start, and the end of a range. */
type RangeType = { start: number; end?: number };

/**
 * Parses one English date phrase.
 *
 * @returns The instant, or `undefined` when the phrase is not recognized.
 */
export function parseEnglishDate({
    text,
    ...context
}: ContextType & { text: string }): Date | undefined {
    return parseEnglishRange({ text, ...context })?.date;
}

/**
 * Finds English date phrases in a longer text.
 */
export function findEnglishDates({
    text,
    ...context
}: ContextType & { text: string }): {
    text: string;
    index: number;
    start: Date;
    end?: Date;
}[] {
    const found: {
        text: string;
        index: number;
        start: Date;
        end?: Date;
    }[] = [];
    const tokens = Array.from(text.matchAll(/\w+/g), (match) => ({
        start: match.index,
        end: match.index + match[0].length,
    }));
    // Where the last phrase that was found ends.
    let readEnd = 0;
    // The last phrase, found or left out.
    let previous:
        | { text: string; end: number; isFound: boolean; isRepeated: boolean }
        | undefined;
    for (let start = 0; start < tokens.length; start += 1) {
        const token = tokens[start] as { start: number; end: number };
        // A token inside a number, such as the `5` of `1.5`, starts no phrase.
        if (
            /\d[.,:]$/.test(
                text.slice(Math.max(0, token.start - 2), token.start),
            )
        )
            continue;
        if (
            !isDateStarter(text.slice(token.start, token.end)) &&
            !relativeStarter.test(text.slice(token.start, token.start + 24))
        ) {
            continue;
        }
        if (followsLength(text, token.start)) continue;

        let matched:
            | {
                  end: number;
                  slice: string;
                  isRepeated: boolean;
                  parsed?: { date: Date; end?: Date };
              }
            | undefined;
        const last = Math.min(tokens.length, start + 12);
        for (let stop = last; stop > start; stop -= 1) {
            const endToken = tokens[stop - 1] as { start: number; end: number };
            if (endToken.end - token.start > maximumPhraseLength) continue;
            const sliceEnd = endToken.end;
            const slice = text.slice(token.start, sliceEnd);
            // The number goes on, as `3.5` or a range that did not parse.
            if (/^[.–-]\d/.test(text.slice(sliceEnd, sliceEnd + 2))) continue;
            if (sentenceBreak.test(slice)) continue;
            if (isBareClock(slice)) continue;
            const phrase =
                startsWithShortWeekday.test(slice) &&
                /\bon\s+$/i.test(
                    text.slice(Math.max(0, token.start - 8), token.start),
                )
                    ? `on ${slice}`
                    : slice;
            if (satOrSunWord.test(phrase)) continue;
            const parsed = parseEnglishRange({ text: phrase, ...context });
            if (parsed === undefined) continue;
            if (rejectsInAgo({ text, index: token.start, slice })) continue;
            if (stopsInDayRange({ text, end: sliceEnd, slice })) continue;
            // `5 days from Monday to Friday` is not five days after Monday.
            if (
                /\sfrom\s/i.test(slice) &&
                /^\s+to\s/i.test(text.slice(sliceEnd, sliceEnd + 5))
            ) {
                continue;
            }

            const around = wordsAround({
                text,
                start: token.start,
                end: sliceEnd,
                readEnd,
            });
            // A shorter part of the same phrase is no better, so none is tried.
            const isRepeated =
                isRepeatedDay({ match: slice, ...around }) ||
                (previous?.isRepeated === true &&
                    continuesDayList({
                        gap: text.slice(previous.end, token.start),
                        match: slice,
                    }));
            const isLeftOut =
                isRepeated ||
                isPartOfLongerPhrase({ match: slice, ...around }) ||
                (parsed.date.getTime() > context.now &&
                    isSinceOpenDay({ match: slice, before: around.before }));
            matched = {
                end: sliceEnd,
                slice,
                isRepeated,
                ...(isLeftOut ? {} : { parsed }),
            };
            break;
        }

        if (matched === undefined) continue;

        const isJoined =
            previous !== undefined &&
            areOnePhrase({
                first: previous.text,
                gap: text.slice(previous.end, token.start),
                second: matched.slice,
            });
        // Two parts of a phrase that is not read as one are both left out.
        if (isJoined && previous?.isFound) found.pop();
        const parsed = isJoined ? undefined : matched.parsed;
        previous = {
            text: matched.slice,
            end: matched.end,
            isFound: parsed !== undefined,
            isRepeated: matched.isRepeated,
        };
        if (parsed !== undefined) {
            readEnd = matched.end;
            found.push({
                text: matched.slice,
                index: token.start,
                start: parsed.date,
                ...(parsed.end !== undefined ? { end: parsed.end } : {}),
            });
        }

        while (
            start + 1 < tokens.length &&
            (tokens[start + 1] as { start: number }).start < matched.end
        ) {
            start += 1;
        }
    }

    return found;
}

/** Whether a token can begin an English date phrase. */
function isDateStarter(token: string): boolean {
    const word = token.toLowerCase();

    return (
        /^\d/.test(word) ||
        starterWords.includes(word) ||
        months.some(
            (month) => month.startsWith(word) || word.startsWith(month),
        ) ||
        weekdays.includes(word) ||
        weekdayShortNames.includes(word)
    );
}

/**
 * Whether the text before `index` is a length counted from it, as in
 * `a few weeks from tomorrow` or `two Fridays from now`, so the phrase alone
 * would be another day.
 */
function followsLength(text: string, index: number): boolean {
    return lengthBefore.test(text.slice(Math.max(0, index - 24), index));
}

/** Whether `slice` is only a clock, which the finder does not treat as a date. */
function isBareClock(slice: string): boolean {
    return /^\d{1,2}:\d{2}(?:\s*[-–]\s*\d{1,2}:\d{2})?$/.test(slice);
}

/** Whether an `in …` phrase is really `… ago`. */
function rejectsInAgo({
    text,
    index,
    slice,
}: {
    text: string;
    index: number;
    slice: string;
}): boolean {
    if (!/^in\b/i.test(slice)) return false;

    return /^\s+ago\b/i.test(text.slice(index + slice.length));
}

/** `March 3 to 5 April` is two dates, not the range `March 3 to 5`. */
function stopsInDayRange({
    text,
    end,
    slice,
}: {
    text: string;
    end: number;
    slice: string;
}): boolean {
    return (
        / (?:to|until|till) \d{1,2}(?:st|nd|rd|th)?$/i.test(slice) &&
        new RegExp(`^\\s+(?:${monthNames})\\b`, "i").test(
            text.slice(end, end + 24),
        )
    );
}

/**
 * The words of the same sentence before and after a phrase. Those before
 * start where the last phrase ends.
 */
function wordsAround({
    text,
    start,
    end,
    readEnd,
}: {
    text: string;
    start: number;
    end: number;
    readEnd: number;
}): { before: string; after: string } {
    const before = text.slice(Math.max(readEnd, start - 40), start);
    const after = text.slice(end, end + 40);

    return {
        before: before.split(sentenceBreak).at(-1) as string,
        after: after.split(sentenceBreak)[0] as string,
    };
}

/**
 * Whether two matches are a clock and its day, the ends of a range, or a
 * length counted back from a named day, as in `a week ago today`.
 */
function areOnePhrase({
    first,
    gap,
    second,
}: {
    first: string;
    gap: string;
    second: string;
}): boolean {
    const isClockAndDay =
        isClockOnly(first) !== isClockOnly(second) && linksClockToDay(gap);

    const isLengthAndDay =
        /\bago$/i.test(first) &&
        gap.trim() === "" &&
        /^(?:today|yesterday|tomorrow)\b/i.test(second);

    return (
        isClockAndDay ||
        isLengthAndDay ||
        joinsRangeEnds({ first, gap, second })
    );
}

/**
 * Parses one English date or range.
 *
 * @returns The range, or `undefined` when the phrase is not recognized or
 * lands outside the `Date` range, as `in 99999999999 days` does.
 */
export function parseEnglishRange({
    text,
    ...context
}: ContextType & { text: string }): { date: Date; end?: Date } | undefined {
    const range = readEnglishRange({ text, context });
    if (range === undefined) return undefined;

    const date = dateFromInstant(range.start);
    const end =
        range.end === undefined ? undefined : dateFromInstant(range.end);
    if (date === undefined || (range.end !== undefined && end === undefined)) {
        return undefined;
    }

    return end === undefined ? { date } : { date, end };
}

/** Tries the ranges, then a single day or time. */
function readEnglishRange({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): RangeType | undefined {
    // A dot inside a number stays, so `3.5 days ago` is not read as 35 days.
    const normalized = text
        .toLowerCase()
        .replace(/\.(?!\d)/g, "")
        .replace(/[\s,]+/g, " ")
        .replaceAll("–", "-")
        // The British `5.30pm`.
        .replace(/\b(\d{1,2})\.(\d\d)(?= ?[ap]m\b)/g, "$1:$2")
        .replace(countWord, (word) => String(countWords.indexOf(word) + 1))
        .replace(
            shortWeekday,
            (_, before: string, name: string) =>
                `${before} ${weekdays.find((day) => day.startsWith(name)) as string}`,
        )
        .replace(onWeekday, "")
        .trim();
    if (normalized.length === 0) return undefined;

    const clocks = parseClockRange({ text: normalized, context });
    if (clocks !== undefined) return clocks;

    const range = parseRangePhrase({ text: normalized, context });
    if (range !== undefined) return range;

    const { dateText, time } = splitTime(normalized);
    // A length in hours or minutes is an instant, which takes no second clock.
    if (
        time !== undefined &&
        /(?:hour|hr|minute|min)s?(?: |$)/.test(dateText)
    ) {
        return undefined;
    }

    const day = parseDayPhrase({ text: dateText, context });
    if (day === undefined) return undefined;
    if (time === undefined) return { start: day };

    return {
        start:
            instantFromWallTime({
                parts: { ...civilDay({ instant: day, context }), ...time },
                timeZone: context.timeZone,
                disambiguation: "compatible",
            }) ?? day,
    };
}

/**
 * Handles `tomorrow 5pm-6pm`, `10-11am on Friday` and `from 9:00 to 17:00`.
 *
 * The last clock needs am or pm, or both clocks need minutes. A first clock
 * with neither takes the half of the day that puts it before the last one. An
 * end that is not after its start is on the next day.
 */
function parseClockRange({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): RangeType | undefined {
    if (text.length > maximumPhraseLength) return undefined;

    const [, before, from = "", to = "", after] = clockRange.exec(text) ?? [];
    if (from === "" || (before !== undefined && after !== undefined)) {
        return undefined;
    }

    const isExact = (clock: string) => /[m:n]/.test(clock);
    if (!isExact(to) || (/^[\d:]+$/.test(to) && !isExact(from))) {
        return undefined;
    }

    const end = readClock(to);
    const half = /[ap]m$/.exec(to)?.[0];
    let start = readClock(from);
    if (half !== undefined && /^[\d:]+$/.test(from)) {
        start = readClock(from + half);
        if (start !== undefined && end !== undefined && start >= end) {
            start = readClock(from + (half === "am" ? "pm" : "am"));
        }
    }
    if (start === undefined || end === undefined || start === end) {
        return undefined;
    }

    const dayText = before ?? after ?? "";
    const day = /(?:hour|hr|minute|min)s?(?: |$)/.test(dayText)
        ? undefined
        : parseDayPhrase({ text: dayText, context });
    if (day === undefined) return undefined;

    const first = civilDay({ instant: day, context });
    const place = (minutes: number, dayCount: number) =>
        instantFromWallTime({
            parts: {
                ...addGregorianDays({ ...first, dayCount }),
                hour: Math.floor(minutes / 60),
                minute: minutes % 60,
                second: 0,
                millisecond: 0,
            },
            timeZone: context.timeZone,
            disambiguation: "compatible",
        });
    const startInstant = place(start, 0);
    const endInstant = place(end, end < start ? 1 : 0);

    return startInstant === undefined || endInstant === undefined
        ? undefined
        : { start: startInstant, end: endInstant };
}

/** The minutes from midnight of `5pm`, `17:30`, `noon` or `midnight`. */
export function readClock(text: string): number | undefined {
    if (text === "noon") return 12 * 60;
    if (text === "midnight") return 0;

    const [, hourText, minuteText = "0", meridiem] =
        /^(\d{1,2})(?::(\d\d))? ?([ap]m)?$/.exec(text) ?? [];
    const hour = toHour({ hour: Number(hourText), meridiem });
    const minute = Number(minuteText);

    return hour === undefined || minute > 59 ? undefined : hour * 60 + minute;
}

/** @returns A range, or `undefined` when the phrase is a single date. */
function parseRangePhrase({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): RangeType | undefined {
    // Before `from … to …`, which would read `from 3 to 5 March` as two days.
    const monthSpan = parseMonthSpan({ text, context });
    if (monthSpan !== undefined) return monthSpan;

    const fromTo = splitFromTo(text);
    if (fromTo !== undefined) {
        const start = parseDayPhrase({ text: fromTo.start, context });
        if (start === undefined) return undefined;

        const end = parseRangeEnd({ text: fromTo.end, start, context });
        if (end === undefined) return undefined;

        return {
            start,
            end: startOfDayFrom({ instant: end, dayCount: 1, context }),
        };
    }

    const span = /^(this|next|last) (weekend|week|month|quarter|year)$/.exec(
        text,
    );
    if (span?.[1] === undefined) {
        return context.readsPeriods
            ? parsePeriod({ text, context })
            : undefined;
    }

    const offset = span[1] === "next" ? 1 : span[1] === "last" ? -1 : 0;
    if (span[2] === "week" || span[2] === "weekend") {
        const weekend = span[2] === "weekend";
        const first = dayOfWeek({
            weekday: weekend ? 6 : 1,
            weekOffset: offset,
            context,
        });

        return rangeOfDays({
            first,
            after: addGregorianDays({ ...first, dayCount: weekend ? 2 : 7 }),
            context,
        });
    }

    const unit = span[2] as keyof typeof periodMonths;
    const { year, month } = firstDayOfPeriod({ unit, context });
    const length = periodMonths[unit];

    return rangeOfMonths({
        year,
        month: month + offset * length,
        length,
        context,
    });
}

/**
 * Splits a phrase into its day and its clock, which may come first, as in
 * `5pm tomorrow`. A clock without a day is today.
 */
function splitTime(text: string): { dateText: string; time?: ClockType } {
    const leading =
        /^(?:at )?(noon|midnight|\d{1,2}(?::\d\d)? ?[ap]m|\d{1,2}:\d\d|(?<=^at )\d{1,2}(?= (?:on |today$|tonight$|tomorrow$))) (?:on )?(.+)$/.exec(
            text,
        );
    if (leading !== null) {
        const [, clock = "", day = ""] = leading;
        // The clock is read as if it came last.
        const read = splitTrailingTime(`${day} at ${clock}`);
        if (read.time !== undefined) return read;
    }

    // A bare number says too little on its own: `at 5` may go on `at 5 shops`.
    return splitTrailingTime(
        text.startsWith("at ") && !/^at \d+$/.test(text)
            ? `today ${text}`
            : text,
    );
}

/** Reads a phrase that names a day and no clock. */
function parseDayPhrase({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): number | undefined {
    return (
        parseRelativeDay({ text, context }) ??
        parseDayFromDay({ text, context }) ??
        parseNamedDay({ text, context })
    );
}

/** The civil day an instant falls on. */
function civilDay({
    instant,
    context,
}: {
    instant: number;
    context: ContextType;
}): DayType {
    const { year, month, day } = readDateParts({
        epochMilliseconds: instant,
        timeZone: context.timeZone,
    });

    return { year, month, day };
}

/**
 * Handles `March 3-5`, `3-5 March`, and the same with `to` or `until`.
 *
 * @returns The inclusive day span as a half-open interval.
 */
function parseMonthSpan({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): RangeType | undefined {
    const groups = (
        /^(?:from )?(?<name>[a-z]+) (?<first>\d{1,2})(?:st|nd|rd|th)?(?: ?- ?| to | until | till )(?:the )?(?<last>\d{1,2})(?:st|nd|rd|th)?(?<year> \d{4})?$/.exec(
            text,
        ) ??
        /^(?:from )?(?:the )?(?<first>\d{1,2})(?:st|nd|rd|th)?(?: ?- ?| to | until | till )(?:the )?(?<last>\d{1,2})(?:(?:st|nd|rd|th)(?: of)?)? (?<name>[a-z]+)(?<year> \d{4})?$/.exec(
            text,
        )
    )?.groups;
    if (groups === undefined) return undefined;

    const { name = "", first = "", last = "", year = "" } = groups;
    if (Number(last) < Number(first)) return undefined;

    const start = parseMonthDay({ text: `${name} ${first}${year}`, context });
    if (start === undefined) return undefined;

    const end = parseMonthDay({
        text: `${name} ${last} ${String(civilDay({ instant: start, context }).year)}`,
        context,
    });
    if (end === undefined) return undefined;

    return {
        start,
        end: startOfDayFrom({ instant: end, dayCount: 1, context }),
    };
}

/**
 * Splits `from Monday to Wednesday` on the last ` to `.
 *
 * The search is a single scan, so a long chain of ` to ` stays linear.
 *
 * @returns The two sides, or `undefined` when the phrase is not that shape.
 */
function splitFromTo(text: string): { start: string; end: string } | undefined {
    if (!text.startsWith("from ")) return undefined;

    const rest = text.slice("from ".length);
    const separator = rest.lastIndexOf(" to ");
    if (separator <= 0) return undefined;

    return {
        start: rest.slice(0, separator),
        end: rest.slice(separator + " to ".length),
    };
}

/**
 * The end of a `from ... to ...` phrase, on or after its start.
 *
 * A bare weekday or a month day with no year names no exact day. When it
 * lands before the start, it moves to its first occurrence after the start.
 *
 * @returns The day, or `undefined` when the phrase is not a day or names one before the start.
 */
function parseRangeEnd({
    text,
    start,
    context,
}: {
    text: string;
    start: number;
    context: ContextType;
}): number | undefined {
    const startDay = civilDay({ instant: start, context });
    const isBeforeStart = (instant: number) =>
        gregorianDayNumber(civilDay({ instant, context })) <
        gregorianDayNumber(startDay);
    const end = parseDayPhrase({ text, context });
    if (end === undefined || !isBeforeStart(end)) return end;

    const namesExactDay =
        !weekdays.includes(text) &&
        (/\d{4}/.test(text) || parseMonthDay({ text, context }) === undefined);

    return namesExactDay
        ? undefined
        : parseDayPhrase({
              text,
              context: { ...context, now: start, preferFuture: true },
          });
}

/** The start of the civil day `dayCount` days from the day of `instant`. */
function startOfDayFrom({
    instant,
    dayCount,
    context,
}: {
    instant: number;
    dayCount: number;
    context: ContextType;
}): number {
    return startOf({
        day: addGregorianDays({
            ...civilDay({ instant, context }),
            dayCount,
        }),
        context,
    });
}

/** The first instant of a civil day. */
function startOf({
    day,
    context,
}: {
    day: DayType;
    context: ContextType;
}): number {
    return startOfCivilDay({ date: day, timeZone: context.timeZone });
}

/**
 * Handles `last 7 days`, `next 2 weeks`, `past 24 hours`, `Q3 2026`,
 * `December 2026`, `2025`, and `week to date` through `year to date`.
 */
function parsePeriod({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): RangeType | undefined {
    const rolling = /^(last|past|next) (\d{1,4}) (day|week|month|year)s?$/.exec(
        text,
    );
    if (rolling !== null) {
        return parseRollingPeriod({
            isNext: rolling[1] === "next",
            amount: Number(rolling[2]),
            unit: rolling[3] as string,
            context,
        });
    }

    const clockRolling =
        /^(last|past|next) (\d{1,4}) (hour|hr|minute|min)s?$/.exec(text);
    if (clockRolling !== null) {
        return parseRollingClockPeriod({
            isNext: clockRolling[1] === "next",
            amount: Number(clockRolling[2]),
            unit: clockRolling[3] as string,
            context,
        });
    }

    const current = today(context);
    const toDate = /^(week|month|quarter|year) to date$/.exec(text);
    if (toDate !== null) {
        return rangeOfDays({
            first: firstDayOfPeriod({
                unit: toDate[1] as "week" | keyof typeof periodMonths,
                context,
            }),
            after: addGregorianDays({ ...current, dayCount: 1 }),
            context,
        });
    }

    const quarter = /^q([1-4]) (\d{4})$/.exec(text);
    if (quarter !== null) {
        return rangeOfMonths({
            year: Number(quarter[2]),
            month: Number(quarter[1]) * 3 - 2,
            length: 3,
            context,
        });
    }

    const named = /^(?:([a-z]+) )?(\d{4})$/.exec(text);
    if (named === null) return undefined;

    const month = named[1] === undefined ? 1 : monthNumber(named[1]);
    if (month === undefined) return undefined;

    return rangeOfMonths({
        year: Number(named[2]),
        month,
        length: named[1] === undefined ? 12 : 1,
        context,
    });
}

/**
 * The days of `last N days` and `next N weeks`. Both include today.
 *
 * @returns The range, or `undefined` for an amount of 0.
 */
function parseRollingPeriod({
    isNext,
    amount,
    unit,
    context,
}: {
    isNext: boolean;
    amount: number;
    unit: string;
    context: ContextType;
}): RangeType | undefined {
    if (amount === 0) return undefined;

    const current = today(context);
    // A period back ends after today, and a period ahead starts on it.
    const anchor = isNext
        ? current
        : addGregorianDays({ ...current, dayCount: 1 });
    const signed = isNext ? amount : -amount;
    const other =
        unit === "day" || unit === "week"
            ? addGregorianDays({
                  ...anchor,
                  dayCount: signed * (unit === "week" ? 7 : 1),
              })
            : addGregorianMonths({
                  ...anchor,
                  monthCount: signed * (unit === "year" ? 12 : 1),
                  overflow: "constrain",
              });

    return rangeOfDays({
        first: isNext ? anchor : other,
        after: isNext ? other : anchor,
        context,
    });
}

/**
 * The elapsed time of `last N hours` or `next N minutes`, which ends or
 * starts at `now`.
 *
 * @returns The range, or `undefined` for an amount of 0.
 */
function parseRollingClockPeriod({
    isNext,
    amount,
    unit,
    context,
}: {
    isNext: boolean;
    amount: number;
    unit: string;
    context: ContextType;
}): RangeType | undefined {
    if (amount === 0) return undefined;

    const length =
        amount *
        (unit.startsWith("h")
            ? MILLISECONDS_PER_CLOCK_UNIT.hour
            : MILLISECONDS_PER_CLOCK_UNIT.minute);

    return isNext
        ? { start: context.now, end: context.now + length }
        : { start: context.now - length, end: context.now };
}

/** The civil day of the reference instant. */
function today(context: ContextType): DayType {
    return civilDay({ instant: context.now, context });
}

/** The day of the week `weekOffset` weeks from this one, weeks starting Monday. */
function dayOfWeek({
    weekday,
    weekOffset,
    context,
}: {
    weekday: number;
    weekOffset: number;
    context: ContextType;
}): DayType {
    const current = today(context);

    return addGregorianDays({
        ...current,
        dayCount: weekday - isoWeekdayNumber(current) + 7 * weekOffset,
    });
}

/** The range from the start of one day to the start of another. */
function rangeOfDays({
    first,
    after,
    context,
}: {
    first: DayType;
    after: DayType;
    context: ContextType;
}): RangeType {
    return {
        start: startOf({ day: first, context }),
        end: startOf({ day: after, context }),
    };
}

/** The first day of the week, month, quarter or year of today, weeks starting Monday. */
function firstDayOfPeriod({
    unit,
    context,
}: {
    unit: "week" | keyof typeof periodMonths;
    context: ContextType;
}): DayType {
    if (unit === "week") {
        return dayOfWeek({ weekday: 1, weekOffset: 0, context });
    }

    const { year, month } = today(context);

    return { year, month: month - ((month - 1) % periodMonths[unit]), day: 1 };
}

/** The range of whole months that starts at a month. */
function rangeOfMonths({
    year,
    month,
    length,
    context,
}: {
    year: number;
    month: number;
    length: number;
    context: ContextType;
}): RangeType {
    /** The first day of the month `monthCount` months after `month`. */
    const monthStart = (monthCount: number): DayType =>
        addGregorianMonths({
            year,
            month,
            day: 1,
            monthCount,
            overflow: "constrain",
        });

    return rangeOfDays({
        first: monthStart(0),
        after: monthStart(length),
        context,
    });
}

/** Splits a clock from the end of a phrase. */
function splitTrailingTime(text: string): {
    dateText: string;
    time?: ClockType;
} {
    const clock =
        /(?:^|(?<at> at)? )(?<hour>\d{1,2})(?::(?<minutes>\d\d))?(?: ?(?<meridiem>[ap]m))?$/.exec(
            text,
        );
    const { at, minutes, meridiem } = clock?.groups ?? {};
    if (
        clock !== null &&
        (at !== undefined || minutes !== undefined || meridiem !== undefined)
    ) {
        const hour = toHour({ hour: Number(clock.groups?.hour), meridiem });
        const minute = Number(minutes ?? "0");
        if (hour === undefined || minute > 59) return { dateText: text };

        return placeTime({
            dateText: text.slice(0, clock.index).trim(),
            hour,
            minute,
            isBare: meridiem === undefined,
        });
    }

    for (const [word, hour] of [
        ["noon", 12],
        ["midnight", 0],
    ] as const) {
        if (text === word) {
            return placeTime({ dateText: "today", hour });
        }

        if (text.endsWith(` ${word}`)) {
            return placeTime({
                dateText: withoutAt(text.slice(0, -word.length - 1)),
                hour,
            });
        }
    }

    return { dateText: text };
}

/**
 * Puts a clock on a day. After `tonight` a bare hour from 5 to 11 is in the
 * evening, `tonight at 9`, and an hour of the night, `tonight at 1` or
 * `tonight at midnight`, belongs to the next day.
 */
function placeTime({
    dateText,
    hour,
    minute = 0,
    isBare = false,
}: {
    dateText: string;
    hour: number;
    minute?: number;
    isBare?: boolean;
}): { dateText: string; time: ClockType } {
    const time = { hour, minute, second: 0, millisecond: 0 };
    if (dateText !== "tonight") return { dateText, time };
    if (isBare && hour >= 5 && hour <= 11) {
        return { dateText, time: { ...time, hour: hour + 12 } };
    }
    if (isBare && hour === 12) {
        return { dateText: "tomorrow", time: { ...time, hour: 0 } };
    }

    return { dateText: hour < 6 ? "tomorrow" : dateText, time };
}

/** @returns The text without a trailing `at`, trimmed. */
function withoutAt(text: string): string {
    const trimmed = text.trim();

    return trimmed.endsWith(" at") ? trimmed.slice(0, -3).trim() : trimmed;
}

/**
 * Handles `in 3 days`, `2 weeks ago`, `half an hour ago`, `a month from now`
 * and `in 1 hour and 30 minutes`.
 */
function parseRelativeDay({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): number | undefined {
    const [, start, amount, name, nextAmount, nextName, end] =
        /^(in )?(\d+|an?|half an) (day|week|month|year|hour|hr|minute|min)s?(?: (?:and )?(\d+|an?) (day|week|month|year|hour|hr|minute|min)s?)?( ago| from now)?$/.exec(
            text,
        ) ?? [];
    if (
        amount === undefined ||
        (start === undefined ? end === undefined : end === " ago")
    ) {
        return undefined;
    }

    const sign = end === " ago" ? -1 : 1;
    const unit = durationUnits[name as keyof typeof durationUnits];
    if (amount === "half an") {
        return unit === "hours" && nextAmount === undefined
            ? addLength({
                  instant: context.now,
                  duration: { minutes: sign * 30 },
                  context,
              })
            : undefined;
    }

    const duration: DurationType = { [unit]: sign * readCount(amount) };
    if (nextAmount !== undefined) {
        const nextUnit = durationUnits[nextName as keyof typeof durationUnits];
        if (nextUnit === unit) return undefined;

        duration[nextUnit] = sign * readCount(nextAmount);
    }

    return addLength({ instant: context.now, duration, context });
}

/** Handles `the day after tomorrow`, `2 weeks from Monday` and `3 days before Dec 25`. */
function parseDayFromDay({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): number | undefined {
    const [, amount, name, direction, dayText] =
        /^(?:(?:(\d+|an?) (day|week|month|year)s?)|(?:the )?day) (from|after|before) (.+)$/.exec(
            text,
        ) ?? [];
    if (dayText === undefined) return undefined;

    const instant = parseNamedDay({ text: dayText, context });
    if (instant === undefined) return undefined;

    const unit = durationUnits[(name ?? "day") as keyof typeof durationUnits];
    const sign = direction === "before" ? -1 : 1;

    return addLength({
        instant,
        duration: { [unit]: sign * readCount(amount ?? "a") },
        context,
    });
}

/** A day that is named or written out, not counted from another one. */
function parseNamedDay({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): number | undefined {
    return (
        parseKeywordDay({ text, context }) ??
        parseWeekdayDay({ text, context }) ??
        parseIsoDay({ text, context }) ??
        parseMonthDay({ text, context })
    );
}

/**
 * @returns The hour from 0 through 23, or `undefined`.
 */
function toHour({
    hour,
    meridiem,
}: {
    hour: number;
    meridiem: string | undefined;
}): number | undefined {
    if (meridiem === undefined) {
        return hour >= 0 && hour <= 23 ? hour : undefined;
    }

    if (hour < 1 || hour > 12) return undefined;

    const afternoon = meridiem.startsWith("p");
    if (hour === 12) return afternoon ? 12 : 0;

    return afternoon ? hour + 12 : hour;
}

/** Handles `today`, `now`, `tomorrow`, `yesterday`, `tonight`, and the empty phrase. */
function parseKeywordDay({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): number | undefined {
    const current = today(context);
    if (text === "" || text === "today")
        return startOf({ day: current, context });
    if (text === "now") return context.now;

    if (text === "tomorrow" || text === "yesterday") {
        return startOf({
            day: addGregorianDays({
                ...current,
                dayCount: text === "tomorrow" ? 1 : -1,
            }),
            context,
        });
    }

    if (text === "tonight") {
        return instantFromWallTime({
            parts: {
                ...current,
                hour: 18,
                minute: 0,
                second: 0,
                millisecond: 0,
            },
            timeZone: context.timeZone,
            disambiguation: "compatible",
        });
    }

    return undefined;
}

/** The instant a length away, on the clock of the zone. */
function addLength({
    instant,
    duration,
    context,
}: {
    instant: number;
    duration: DurationType;
    context: ContextType;
}): number | undefined {
    return addDurationToInstant({
        epochMilliseconds: instant,
        duration,
        timeZone: context.timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
}

/** The number of `3`, `a` or `an`. */
function readCount(text: string): number {
    return text.startsWith("a") ? 1 : Number(text);
}

/**
 * Handles `monday`, `this friday`, `next tuesday`, and `last sunday`.
 *
 * `this` and `next` name a day of this and the next calendar week, and `last`
 * the most recent such day before today.
 */
function parseWeekdayDay({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): number | undefined {
    const qualified =
        /^(this|next|last) (monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/.exec(
            text,
        );
    if (qualified?.[1] !== undefined && qualified[2] !== undefined) {
        const weekday = weekdays.indexOf(qualified[2]) + 1;
        const isStillAhead = weekday >= isoWeekdayNumber(today(context));
        const weekOffset =
            qualified[1] === "next"
                ? 1
                : qualified[1] === "last" && isStillAhead
                  ? -1
                  : 0;

        return startOf({
            day: dayOfWeek({ weekday, weekOffset, context }),
            context,
        });
    }

    const bareWeekday = weekdays.indexOf(text);
    if (bareWeekday < 0) return undefined;

    const thisWeek = dayOfWeek({
        weekday: bareWeekday + 1,
        weekOffset: 0,
        context,
    });
    const difference =
        gregorianDayNumber(thisWeek) - gregorianDayNumber(today(context));
    const moved =
        context.preferFuture && difference < 0
            ? 7
            : !context.preferFuture && difference > 0
              ? -7
              : 0;

    return startOf({
        day: addGregorianDays({ ...thisWeek, dayCount: moved }),
        context,
    });
}

/** Handles `2026-11-28`. */
function parseIsoDay({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): number | undefined {
    const day = parseCalendarText(text.replace(weekdayBeforeDate, ""));

    return day === undefined ? undefined : startOfWritten({ day, context });
}

/** Handles `28 November`, `Nov 28` and `28 Nov 2026`. */
function parseMonthDay({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): number | undefined {
    const written = text.replace(weekdayBeforeDate, "");
    const groups = (
        /^(?<name>[a-z]+)\s+(?<day>\d{1,2})(?:st|nd|rd|th)?(?:\s+(?<year>\d{4}))?$/.exec(
            written,
        ) ??
        // `of` needs an ordinal, as in `the 5th of March`.
        /^(?:the\s+)?(?<day>\d{1,2})(?:(?:st|nd|rd|th)(?:\s+of)?)?\s+(?<name>[a-z]+)(?:\s+(?<year>\d{4}))?$/.exec(
            written,
        )
    )?.groups;
    if (groups === undefined) return undefined;

    const month = monthNumber(groups.name as string);
    const day = Number(groups.day);
    if (month === undefined || day < 1 || day > 31) return undefined;

    const year =
        groups.year === undefined
            ? resolveYear({
                  month,
                  day,
                  today: today(context),
                  preferFuture: context.preferFuture,
              })
            : Number(groups.year);
    if (year === undefined || !isRealGregorianDay({ year, month, day })) {
        return undefined;
    }

    return startOfWritten({ day: { year, month, day }, context });
}

/** The first instant of a day written out in the text, or `undefined` when the zone skipped that day whole. */
function startOfWritten({
    day,
    context,
}: {
    day: DayType;
    context: ContextType;
}): number | undefined {
    const start = startOf({ day, context });

    return civilDay({ instant: start, context }).day === day.day
        ? start
        : undefined;
}

/** @returns The month from 1, or `undefined`. */
function monthNumber(name: string): number | undefined {
    const index = months.findIndex(
        (month) =>
            name === month ||
            name === month.slice(0, 3) ||
            (name === "sept" && month === "september"),
    );

    return index < 0 ? undefined : index + 1;
}

/**
 * The nearest year in the chosen direction that has the day.
 *
 * Today counts as the future when `preferFuture` is true and as the past
 * when it is false. A leap day waits for the next leap year.
 *
 * @returns The year, or `undefined` when no year has the day.
 */
function resolveYear({
    month,
    day,
    today,
    preferFuture,
}: {
    month: number;
    day: number;
    today: { year: number; month: number; day: number };
    preferFuture: boolean;
}): number | undefined {
    const step = preferFuture ? 1 : -1;
    const sameYearUsable = preferFuture
        ? month > today.month || (month === today.month && day >= today.day)
        : month < today.month || (month === today.month && day <= today.day);
    for (let distance = sameYearUsable ? 0 : 1; distance <= 8; distance += 1) {
        const year = today.year + step * distance;
        if (isRealGregorianDay({ year, month, day })) return year;
    }

    return undefined;
}
