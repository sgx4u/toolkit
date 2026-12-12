import type { WeekdayType } from "../types/time.type.js";
import { addDurationToInstant, startOfInstant } from "./arithmetic.util.js";
import { longMonthNames, longWeekdayNames } from "./english-names.util.js";
import { isRealGregorianDay } from "./gregorian.util.js";
import { instantFromWallTime, readDateParts } from "./time-zone.util.js";

const weekdays = longWeekdayNames.map((name) => name.toLowerCase());
const months = longMonthNames.map((name) => name.toLowerCase());

const monthPattern =
    "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const dayPattern = "\\d{1,2}(?:st|nd|rd|th)?";
const meridiemPattern = "(?:am|pm|a\\.m\\.|p\\.m\\.)";
const clockPattern = `(?:\\s+(?:at\\s+)?(?:\\d{1,2}:\\d{2}\\s*${meridiemPattern}?|\\d{1,2}\\s*${meridiemPattern}|noon|midnight)|\\s+at\\s+\\d{1,2})?`;
const datePhrasePattern = [
    "from\\s+\\w+\\s+to\\s+\\w+",
    `(?:${monthPattern})\\s+${dayPattern}(?:\\s*-\\s*${dayPattern})?(?:,?\\s+\\d{4})?`,
    `${dayPattern}\\s+(?:${monthPattern})(?:,?\\s+\\d{4})?`,
    "\\d{4}-\\d{2}-\\d{2}",
    "(?:next|this|last)\\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|week)",
    "(?:in\\s+)?(?:a|an|\\d+)\\s+(?:day|week|month|year)s?(?:\\s+ago|\\s+from\\s+now)?",
    "now|today|tomorrow|yesterday|tonight",
].join("|");
const findExpression = new RegExp(
    `\\b(?:${datePhrasePattern})${clockPattern}(?![a-z0-9])`,
    "gi",
);

/** A date phrase and the clock time that followed it, if any. */
type DatedTextType = {
    date: Date;
    end?: Date;
};

/**
 * Parses one English date phrase.
 *
 * @param text - The phrase, already trimmed.
 * @param preferFuture - Whether a month-day without a year prefers the future.
 * @returns The instant, or `undefined` when the phrase is not recognized.
 */
export function parseEnglishDate({
    text,
    now,
    timeZone,
    preferFuture,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
    preferFuture: boolean;
}): Date | undefined {
    const parsed = parseEnglishRange({
        functionName: functionName,
        text,
        now,
        timeZone,
        preferFuture,
    });
    return parsed?.date;
}

/**
 * Finds English date phrases in a longer text.
 *
 * @param preferFuture - Whether a month-day without a year prefers the future.
 */
export function findEnglishDates({
    text,
    now,
    timeZone,
    preferFuture,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
    preferFuture: boolean;
}): { text: string; index: number; start: Date; end?: Date }[] {
    const found: { text: string; index: number; start: Date; end?: Date }[] =
        [];
    for (const match of text.matchAll(findExpression)) {
        const phrase = match[0];
        const index = match.index;
        const parsed = parseEnglishRange({
            functionName: functionName,
            text: phrase,
            now,
            timeZone,
            preferFuture,
        });
        if (parsed !== undefined) {
            found.push({
                text: phrase,
                index,
                start: parsed.date,
                ...(parsed.end !== undefined ? { end: parsed.end } : {}),
            });
        }
    }

    return found;
}

/**
 * Parses one English date or range.
 *
 * @param text - The phrase, already trimmed.
 * @param preferFuture - Whether a month-day without a year prefers the future.
 * @returns The range, or `undefined` when the phrase is not recognized or
 * lands outside the `Date` range, as `in 99999999999 days` does.
 */
export function parseEnglishRange(
    rangeArguments: Parameters<typeof readEnglishRange>[0],
): DatedTextType | undefined {
    let parsed: DatedTextType | undefined;
    try {
        parsed = readEnglishRange(rangeArguments);
    } catch (error) {
        if (error instanceof RangeError) return undefined;

        throw error;
    }

    const isUsable = (date: Date | undefined): boolean =>
        date === undefined || Math.abs(date.getTime()) <= 8.64e15;

    return isUsable(parsed?.date) && isUsable(parsed?.end) ? parsed : undefined;
}

function readEnglishRange({
    text,
    now,
    timeZone,
    preferFuture,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
    preferFuture: boolean;
}): DatedTextType | undefined {
    const normalized = text
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ")
        .replace(/[.,]/g, "");
    if (normalized.length === 0) return undefined;

    const range = parseRangePhrase({
        functionName: functionName,
        text: normalized,
        now,
        timeZone,
        preferFuture,
    });
    if (range !== undefined) return range;

    const { dateText, time } = splitTime(normalized);
    const day = parseDayPhrase({
        functionName: functionName,
        text: dateText,
        now,
        timeZone,
        preferFuture,
    });
    if (day === undefined) return undefined;
    if (time === undefined) return { date: new Date(day) };

    const parts = readDateParts({ epochMilliseconds: day, timeZone });
    return {
        date: new Date(
            instantFromWallTime({
                functionName: functionName,
                parts: { ...parts, ...time },
                timeZone,
                disambiguation: "compatible",
            }),
        ),
    };
}

/**
 * Puts the end on or after the start.
 *
 * Each side is resolved on its own, so a weekday or month day that has
 * passed can land in the next week or year while the other side stays.
 * A weekday gap is one week. Anything longer is one year.
 */
function laterEndpoint({
    start,
    end,
    timeZone,
    functionName,
}: {
    functionName: string;
    start: number;
    end: number;
    timeZone: string;
}): number {
    if (end >= start) return end;

    const oneWeekLater = addDurationToInstant({
        functionName: functionName,
        epochMilliseconds: end,
        duration: { days: 7 },
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
    if (oneWeekLater >= start) return oneWeekLater;

    return addDurationToInstant({
        functionName: functionName,
        epochMilliseconds: end,
        duration: { years: 1 },
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
}

/** @returns A range, or `undefined` when the phrase is a single date. */
function parseRangePhrase({
    text,
    now,
    timeZone,
    preferFuture,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
    preferFuture: boolean;
}): DatedTextType | undefined {
    const fromTo = splitFromTo(text);
    if (fromTo !== undefined) {
        const start = parseDayPhrase({
            functionName: functionName,
            text: fromTo.start,
            now,
            timeZone,
            preferFuture,
        });
        const endDay = parseDayPhrase({
            functionName: functionName,
            text: fromTo.end,
            now,
            timeZone,
            preferFuture,
        });
        if (start === undefined || endDay === undefined) return undefined;

        const end = addDurationToInstant({
            functionName: functionName,
            epochMilliseconds: laterEndpoint({
                functionName: functionName,
                start,
                end: endDay,
                timeZone,
            }),
            duration: { days: 1 },
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        });
        return { date: new Date(start), end: new Date(end) };
    }

    const span = /^(this|next|last) (weekend|week)$/.exec(text);
    if (span?.[1] === undefined) {
        return parseMonthSpan({
            functionName: functionName,
            text,
            now,
            timeZone,
            preferFuture,
        });
    }

    const weekOffset = span[1] === "next" ? 1 : span[1] === "last" ? -1 : 0;
    if (span[2] === "weekend") {
        const saturday = weekdayInWeek({
            functionName: functionName,
            now,
            weekday: 6,
            timeZone,
            weekOffset,
        });
        const end = addDurationToInstant({
            functionName: functionName,
            epochMilliseconds: saturday,
            duration: { days: 2 },
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        });

        return { date: new Date(saturday), end: new Date(end) };
    }

    const monday = weekdayInWeek({
        functionName: functionName,
        now,
        weekday: 1,
        timeZone,
        weekOffset,
    });
    const end = addDurationToInstant({
        functionName: functionName,
        epochMilliseconds: monday,
        duration: { weeks: 1 },
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });

    return { date: new Date(monday), end: new Date(end) };
}

function splitTime(text: string): {
    dateText: string;
    time?: {
        hour: number;
        minute: number;
        second: number;
        millisecond: number;
    };
} {
    const clock = readTrailingClock(text);
    if (
        clock !== undefined &&
        (clock.meridiem !== undefined ||
            clock.minutes !== undefined ||
            clock.hasAt)
    ) {
        const hour = toHour({ hour: clock.hour, meridiem: clock.meridiem });
        const minute = Number(clock.minutes ?? "0");
        if (hour === undefined || minute > 59) return { dateText: text };

        return {
            dateText: clock.dateText.trim(),
            time: {
                hour,
                minute,
                second: 0,
                millisecond: 0,
            },
        };
    }

    if (text.endsWith(" noon")) {
        return {
            dateText: withoutAt(text.slice(0, -5)),
            time: { hour: 12, minute: 0, second: 0, millisecond: 0 },
        };
    }

    if (text.endsWith(" midnight")) {
        return {
            dateText: withoutAt(text.slice(0, -9)),
            time: { hour: 0, minute: 0, second: 0, millisecond: 0 },
        };
    }

    if (text === "noon") {
        return {
            dateText: "today",
            time: { hour: 12, minute: 0, second: 0, millisecond: 0 },
        };
    }

    if (text === "midnight") {
        return {
            dateText: "today",
            time: { hour: 0, minute: 0, second: 0, millisecond: 0 },
        };
    }

    return { dateText: text };
}

/** @returns The text without a trailing `at`, trimmed. */
function withoutAt(text: string): string {
    const trimmed = text.trim();

    return trimmed.endsWith(" at") ? trimmed.slice(0, -3).trim() : trimmed;
}

function parseDayPhrase({
    text,
    now,
    timeZone,
    preferFuture,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
    preferFuture: boolean;
}): number | undefined {
    const keywordDay = parseKeywordDay({
        functionName: functionName,
        text,
        now,
        timeZone,
    });
    if (keywordDay !== undefined) return keywordDay;

    const relativeDay = parseRelativeDay({
        functionName: functionName,
        text,
        now,
        timeZone,
    });
    if (relativeDay !== undefined) return relativeDay;

    const weekdayDay = parseWeekdayDay({
        functionName: functionName,
        text,
        now,
        timeZone,
        preferFuture,
    });
    if (weekdayDay !== undefined) return weekdayDay;

    const isoDay = parseIsoDay({ functionName: functionName, text, timeZone });
    if (isoDay !== undefined) return isoDay;

    return parseMonthDay({
        functionName: functionName,
        text,
        now,
        timeZone,
        preferFuture,
    });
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

    const start = rest.slice(0, separator);
    const end = rest.slice(separator + " to ".length);

    return { start, end };
}

/**
 * @param text - A phrase such as `dec 24-26`.
 * @returns The inclusive day span as a half-open interval.
 */
function parseMonthSpan({
    text,
    now,
    timeZone,
    preferFuture,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
    preferFuture: boolean;
}): DatedTextType | undefined {
    const match =
        /^([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?\s*-\s*(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?$/.exec(
            text,
        );
    if (
        match?.[1] === undefined ||
        match[2] === undefined ||
        match[3] === undefined
    ) {
        return undefined;
    }

    if (Number(match[3]) < Number(match[2])) return undefined;

    const start = parseMonthDay({
        functionName: functionName,
        text: `${match[1]} ${match[2]}${match[4] ? ` ${match[4]}` : ""}`,
        now,
        timeZone,
        preferFuture,
    });
    if (start === undefined) return undefined;

    const endDay = parseMonthDay({
        functionName: functionName,
        text: `${match[1]} ${match[3]} ${String(readDateParts({ epochMilliseconds: start, timeZone }).year)}`,
        now,
        timeZone,
        preferFuture,
    });
    if (endDay === undefined) return undefined;

    return {
        date: new Date(start),
        end: new Date(
            addDaysToInstant({
                functionName: functionName,
                epochMilliseconds: endDay,
                dayCount: 1,
                timeZone,
            }),
        ),
    };
}

/**
 * Reads a trailing `4pm`, `16:30`, or `at 4` without trying every earlier split.
 *
 * @returns The date words and the clock, or `undefined` when the end is not a clock.
 */
function readTrailingClock(text: string): TrailingClockType | undefined {
    let cursor = text.length;
    let meridiem: string | undefined;
    if (text.endsWith("am") || text.endsWith("pm")) {
        meridiem = text.slice(cursor - 2);
        cursor -= 2;
        if (text[cursor - 1] === " ") {
            cursor -= 1;
        }
    }

    let minutes: string | undefined;
    if (
        cursor >= 3 &&
        text[cursor - 3] === ":" &&
        isDigitCharacter(text[cursor - 2] as string) &&
        isDigitCharacter(text[cursor - 1] as string)
    ) {
        minutes = text.slice(cursor - 2, cursor);
        cursor -= 3;
    }

    if (cursor === 0 || !isDigitCharacter(text[cursor - 1] as string)) {
        return undefined;
    }

    let hourStart = cursor - 1;
    if (hourStart > 0 && isDigitCharacter(text[hourStart - 1] as string)) {
        hourStart -= 1;
    }

    if (hourStart > 0 && isDigitCharacter(text[hourStart - 1] as string)) {
        return undefined;
    }

    if (text[hourStart - 1] !== " ") return undefined;

    const hasAt = text.slice(0, hourStart - 1).endsWith(" at");
    const clock: TrailingClockType = {
        dateText: text.slice(0, hourStart - 1 - (hasAt ? 3 : 0)),
        hasAt,
        hour: Number(text.slice(hourStart, cursor)),
    };
    if (minutes !== undefined) {
        clock.minutes = minutes;
    }

    if (meridiem !== undefined) {
        clock.meridiem = meridiem;
    }

    return clock;
}

/**
 * @param meridiem - `am` or `pm`, when present.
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
    now,
    timeZone,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
}): number | undefined {
    if (text === "" || text === "today")
        return startOfToday({ functionName: functionName, now, timeZone });
    if (text === "now") return now;

    if (text === "tomorrow" || text === "yesterday") {
        return addDaysToInstant({
            functionName: functionName,
            epochMilliseconds: startOfToday({
                functionName: functionName,
                now,
                timeZone,
            }),
            dayCount: text === "tomorrow" ? 1 : -1,
            timeZone,
        });
    }

    if (text === "tonight") {
        const parts = readDateParts({ epochMilliseconds: now, timeZone });

        return instantFromWallTime({
            functionName: functionName,
            parts: { ...parts, hour: 18, minute: 0, second: 0, millisecond: 0 },
            timeZone,
            disambiguation: "compatible",
        });
    }

    return undefined;
}

/** Handles `in 3 days`, `2 weeks ago`, and `a month from now`. */
function parseRelativeDay({
    text,
    now,
    timeZone,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
}): number | undefined {
    const relative =
        /^(?:in )?(\d+|a|an) (day|week|month|year)s?( ago| from now)?$/.exec(
            text,
        );
    if (relative?.[1] === undefined || relative[2] === undefined) {
        return undefined;
    }

    const amount =
        relative[1] === "a" || relative[1] === "an" ? 1 : Number(relative[1]);
    const sign = relative[3] === " ago" ? -1 : 1;
    const unit = `${relative[2]}s` as "days" | "weeks" | "months" | "years";

    return addDurationToInstant({
        functionName: functionName,
        epochMilliseconds: now,
        duration: { [unit]: sign * amount },
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
}

/** Handles `monday`, `this friday`, `next tuesday`, and `last sunday`. */
function parseWeekdayDay({
    text,
    now,
    timeZone,
    preferFuture,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
    preferFuture: boolean;
}): number | undefined {
    const qualified =
        /^(this|next|last) (monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/.exec(
            text,
        );
    if (qualified?.[1] !== undefined && qualified[2] !== undefined) {
        const weekOffset =
            qualified[1] === "next" ? 1 : qualified[1] === "last" ? -1 : 0;

        return weekdayInWeek({
            functionName: functionName,
            now,
            weekday: (weekdays.indexOf(qualified[2]) + 1) as WeekdayType,
            timeZone,
            weekOffset,
        });
    }

    const bareWeekday = weekdays.indexOf(text);
    if (bareWeekday < 0) return undefined;

    const thisWeek = weekdayInWeek({
        functionName: functionName,
        now,
        weekday: (bareWeekday + 1) as WeekdayType,
        timeZone,
        weekOffset: 0,
    });
    const today = startOfToday({ functionName: functionName, now, timeZone });

    if (preferFuture && thisWeek < today) {
        return addDaysToInstant({
            functionName: functionName,
            epochMilliseconds: thisWeek,
            dayCount: 7,
            timeZone,
        });
    }

    if (!preferFuture && thisWeek > today) {
        return addDaysToInstant({
            functionName: functionName,
            epochMilliseconds: thisWeek,
            dayCount: -7,
            timeZone,
        });
    }

    return thisWeek;
}

/**
 * @param weekday - The ISO weekday.
 * @param weekOffset - `0` is this week, `1` next week, `-1` last week.
 */
function weekdayInWeek({
    now,
    weekday,
    timeZone,
    weekOffset,
    functionName,
}: {
    functionName: string;
    now: number;
    weekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
    timeZone: string;
    weekOffset: number;
}): number {
    const weekStart = startOfInstant({
        functionName,
        epochMilliseconds: addDurationToInstant({
            functionName: functionName,
            epochMilliseconds: now,
            duration: { weeks: weekOffset },
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        }),
        unit: "week",
        timeZone,
        weekStartsOn: 1,
    });
    const current = readDateParts({
        epochMilliseconds: weekStart,
        timeZone,
    }).weekday;
    const delta = weekday - current;

    return addDurationToInstant({
        functionName: functionName,
        epochMilliseconds: weekStart,
        duration: { days: delta },
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
}

/** Handles `2026-11-28`. */
function parseIsoDay({
    text,
    timeZone,
    functionName,
}: {
    functionName: string;
    text: string;
    timeZone: string;
}): number | undefined {
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (
        iso?.[1] === undefined ||
        iso[2] === undefined ||
        iso[3] === undefined
    ) {
        return undefined;
    }

    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    if (!isRealGregorianDay({ year, month, day })) return undefined;

    return instantFromWallTime({
        functionName: functionName,
        parts: {
            year,
            month,
            day,
            hour: 0,
            minute: 0,
            second: 0,
            millisecond: 0,
        },
        timeZone,
        disambiguation: "compatible",
    });
}

/** A clock written at the end of a phrase. */
type TrailingClockType = {
    dateText: string;
    hasAt: boolean;
    hour: number;
    minutes?: string;
    meridiem?: string;
};

function parseMonthDay({
    text,
    now,
    timeZone,
    preferFuture,
    functionName,
}: {
    functionName: string;
    text: string;
    now: number;
    timeZone: string;
    preferFuture: boolean;
}): number | undefined {
    const monthFirst =
        /^([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?$/.exec(text);
    const dayFirst =
        /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)(?:\s+(\d{4}))?$/.exec(text);
    let monthName: string | undefined;
    let dayText: string | undefined;
    let yearText: string | undefined;
    if (monthFirst?.[1] !== undefined && monthFirst[2] !== undefined) {
        monthName = monthFirst[1];
        dayText = monthFirst[2];
        yearText = monthFirst[3];
    } else if (dayFirst?.[1] !== undefined && dayFirst[2] !== undefined) {
        dayText = dayFirst[1];
        monthName = dayFirst[2];
        yearText = dayFirst[3];
    } else {
        return undefined;
    }

    const month = monthNumber(monthName);
    const day = Number(dayText);
    if (month === undefined || day < 1 || day > 31) return undefined;

    const today = readDateParts({ epochMilliseconds: now, timeZone });
    const year =
        yearText === undefined
            ? resolveYear({ month, day, today, preferFuture })
            : Number(yearText);
    if (year === undefined || !isRealGregorianDay({ year, month, day })) {
        return undefined;
    }

    try {
        return instantFromWallTime({
            functionName: functionName,
            parts: {
                year,
                month,
                day,
                hour: 0,
                minute: 0,
                second: 0,
                millisecond: 0,
            },
            timeZone,
            disambiguation: "compatible",
        });
    } catch {
        return undefined;
    }
}

/** @returns Whether it is `0` through `9`. */
function isDigitCharacter(character: string): boolean {
    return character >= "0" && character <= "9";
}

function startOfToday({
    now,
    timeZone,
    functionName,
}: {
    functionName: string;
    now: number;
    timeZone: string;
}): number {
    return startOfInstant({
        functionName: functionName,
        epochMilliseconds: now,
        unit: "day",
        timeZone,
        weekStartsOn: 1,
    });
}

function addDaysToInstant({
    epochMilliseconds,
    dayCount,
    timeZone,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    dayCount: number;
    timeZone: string;
}): number {
    return addDurationToInstant({
        functionName: functionName,
        epochMilliseconds,
        duration: { days: dayCount },
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
}

/** @returns The month from 1, or `undefined`. */
function monthNumber(name: string): number | undefined {
    const index = months.findIndex(
        (month) => month.startsWith(name) && name.length >= 3,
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
