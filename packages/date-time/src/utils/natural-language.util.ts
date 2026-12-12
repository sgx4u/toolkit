import { addDurationToInstant } from "./arithmetic.util.js";
import { dateFromInstant } from "./date-input.util.js";
import { longMonthNames, longWeekdayNames } from "./english-names.util.js";
import {
    addGregorianDays,
    addGregorianMonths,
    gregorianDayNumber,
    isRealGregorianDay,
    ISOWeekdayNumber,
} from "./gregorian.util.js";
import { parseCalendarText } from "./iso.util.js";
import { instantFromWallTime, readDateParts } from "./time-zone.util.js";
import { startOfCivilDay } from "./wall-time.util.js";

const weekdays = longWeekdayNames.map((name) => name.toLowerCase());
const months = longMonthNames.map((name) => name.toLowerCase());

const monthPattern =
    "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const dayPattern = "\\d{1,2}(?:st|nd|rd|th)?";
const meridiemPattern = "(?:am|pm|a\\.m\\.|p\\.m\\.)";
const clockPattern = `(?:\\s+(?:at\\s+)?(?:\\d{1,2}:\\d{2}(?:\\s*${meridiemPattern})?|\\d{1,2}\\s*${meridiemPattern}|noon|midnight)|\\s+at\\s+\\d{1,2})?`;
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

/** What every phrase is read against. */
type ContextType = {
    functionName: string;
    now: number;
    timeZone: string;
    preferFuture: boolean;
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

/** A clock written at the end of a phrase. */
type TrailingClockType = {
    dateText: string;
    hasAt: boolean;
    hour: number;
    minutes?: string;
    meridiem?: string;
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
    ...context
}: ContextType & { text: string }): Date | undefined {
    return parseEnglishRange({ text, ...context })?.date;
}

/**
 * Finds English date phrases in a longer text.
 *
 * @param preferFuture - Whether a month-day without a year prefers the future.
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
    for (const match of text.matchAll(findExpression)) {
        const parsed = parseEnglishRange({ text: match[0], ...context });
        if (parsed !== undefined) {
            found.push({
                text: match[0],
                index: match.index,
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
export function parseEnglishRange({
    text,
    ...context
}: ContextType & { text: string }): { date: Date; end?: Date } | undefined {
    let range: RangeType | undefined;
    try {
        range = readEnglishRange({ text, context });
    } catch (error) {
        if (error instanceof RangeError) return undefined;

        throw error;
    }

    if (range === undefined) return undefined;

    const date = dateFromInstant(range.start);
    const end =
        range.end === undefined ? undefined : dateFromInstant(range.end);
    if (date === undefined || (range.end !== undefined && end === undefined)) {
        return undefined;
    }

    return end === undefined ? { date } : { date, end };
}

function readEnglishRange({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): RangeType | undefined {
    const normalized = text
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ")
        .replace(/[.,]/g, "");
    if (normalized.length === 0) return undefined;

    const range = parseRangePhrase({ text: normalized, context });
    if (range !== undefined) return range;

    const { dateText, time } = splitTime(normalized);
    const day = parseDayPhrase({ text: dateText, context });
    if (day === undefined) return undefined;
    if (time === undefined) return { start: day };

    return {
        start: instantFromWallTime({
            functionName: context.functionName,
            parts: { ...civilDay({ instant: day, context }), ...time },
            timeZone: context.timeZone,
            disambiguation: "compatible",
        }),
    };
}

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

/** The first instant of a civil day. */
function startOf({ day, context }: { day: DayType; context: ContextType }) {
    return startOfCivilDay({ date: day, timeZone: context.timeZone });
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
        dayCount: weekday - ISOWeekdayNumber(current) + 7 * weekOffset,
    });
}

/**
 * Puts the end on or after the start, comparing calendar days.
 *
 * Each side is resolved on its own, so a weekday or month day that has
 * passed can land in the next week or year while the other side stays.
 * A weekday gap is one week. Anything longer is one year.
 */
function laterEndpoint({
    start,
    end,
    context,
}: {
    start: number;
    end: number;
    context: ContextType;
}): number {
    const startNumber = gregorianDayNumber(
        civilDay({ instant: start, context }),
    );
    const endDay = civilDay({ instant: end, context });
    if (gregorianDayNumber(endDay) >= startNumber) return end;

    const oneWeekLater = addGregorianDays({ ...endDay, dayCount: 7 });
    if (gregorianDayNumber(oneWeekLater) >= startNumber) {
        return startOf({ day: oneWeekLater, context });
    }

    return startOf({
        day: addGregorianMonths({
            ...endDay,
            monthCount: 12,
            overflow: "constrain",
            functionName: context.functionName,
        }),
        context,
    });
}

/** @returns A range, or `undefined` when the phrase is a single date. */
function parseRangePhrase({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): RangeType | undefined {
    const fromTo = splitFromTo(text);
    if (fromTo !== undefined) {
        const start = parseDayPhrase({ text: fromTo.start, context });
        const endDay = parseDayPhrase({ text: fromTo.end, context });
        if (start === undefined || endDay === undefined) return undefined;

        return {
            start,
            end: startOfDayFrom({
                instant: laterEndpoint({ start, end: endDay, context }),
                dayCount: 1,
                context,
            }),
        };
    }

    const span = /^(this|next|last) (weekend|week)$/.exec(text);
    if (span?.[1] === undefined) return parseMonthSpan({ text, context });

    const weekOffset = span[1] === "next" ? 1 : span[1] === "last" ? -1 : 0;
    const weekend = span[2] === "weekend";
    const first = dayOfWeek({
        weekday: weekend ? 6 : 1,
        weekOffset,
        context,
    });

    return {
        start: startOf({ day: first, context }),
        end: startOf({
            day: addGregorianDays({ ...first, dayCount: weekend ? 2 : 7 }),
            context,
        }),
    };
}

function splitTime(text: string): { dateText: string; time?: ClockType } {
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
            time: { hour, minute, second: 0, millisecond: 0 },
        };
    }

    for (const [word, hour] of [
        ["noon", 12],
        ["midnight", 0],
    ] as const) {
        if (text === word) {
            return {
                dateText: "today",
                time: { hour, minute: 0, second: 0, millisecond: 0 },
            };
        }

        if (text.endsWith(` ${word}`)) {
            return {
                dateText: withoutAt(text.slice(0, -word.length - 1)),
                time: { hour, minute: 0, second: 0, millisecond: 0 },
            };
        }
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
    context,
}: {
    text: string;
    context: ContextType;
}): number | undefined {
    return (
        parseKeywordDay({ text, context }) ??
        parseRelativeDay({ text, context }) ??
        parseWeekdayDay({ text, context }) ??
        parseIsoDay({ text, context }) ??
        parseMonthDay({ text, context })
    );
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
 * @param text - A phrase such as `dec 24-26`.
 * @returns The inclusive day span as a half-open interval.
 */
function parseMonthSpan({
    text,
    context,
}: {
    text: string;
    context: ContextType;
}): RangeType | undefined {
    const match =
        /^([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?\s*-\s*(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?$/.exec(
            text,
        );
    if (
        match?.[1] === undefined ||
        match[2] === undefined ||
        match[3] === undefined ||
        Number(match[3]) < Number(match[2])
    ) {
        return undefined;
    }

    const start = parseMonthDay({
        text: `${match[1]} ${match[2]}${match[4] ? ` ${match[4]}` : ""}`,
        context,
    });
    if (start === undefined) return undefined;

    const end = parseMonthDay({
        text: `${match[1]} ${match[3]} ${String(civilDay({ instant: start, context }).year)}`,
        context,
    });
    if (end === undefined) return undefined;

    return {
        start,
        end: startOfDayFrom({ instant: end, dayCount: 1, context }),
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
            functionName: context.functionName,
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

/** Handles `in 3 days`, `2 weeks ago`, and `a month from now`. */
function parseRelativeDay({
    text,
    context,
}: {
    text: string;
    context: ContextType;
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
        functionName: context.functionName,
        epochMilliseconds: context.now,
        duration: { [unit]: sign * amount },
        timeZone: context.timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
}

/** Handles `monday`, `this friday`, `next tuesday`, and `last sunday`. */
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
        return startOf({
            day: dayOfWeek({
                weekday: weekdays.indexOf(qualified[2]) + 1,
                weekOffset:
                    qualified[1] === "next"
                        ? 1
                        : qualified[1] === "last"
                          ? -1
                          : 0,
                context,
            }),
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
    const day = parseCalendarText(text);

    return day === undefined ? undefined : startOf({ day, context });
}

function parseMonthDay({
    text,
    context,
}: {
    text: string;
    context: ContextType;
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

    const year =
        yearText === undefined
            ? resolveYear({
                  month,
                  day,
                  today: today(context),
                  preferFuture: context.preferFuture,
              })
            : Number(yearText);
    if (year === undefined || !isRealGregorianDay({ year, month, day })) {
        return undefined;
    }

    return startOf({ day: { year, month, day }, context });
}

/** @returns Whether it is `0` through `9`. */
function isDigitCharacter(character: string): boolean {
    return character >= "0" && character <= "9";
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
