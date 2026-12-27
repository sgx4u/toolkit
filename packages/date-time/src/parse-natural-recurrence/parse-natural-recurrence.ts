import type {
    RecurrenceRuleType,
    RecurrenceWeekdayType,
} from "../types/recurrence.type.js";
import type { WeekdayType } from "../types/time.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { longWeekdayNames } from "../utils/english-names.util.js";
import { addGregorianDays } from "../utils/gregorian.util.js";
import {
    parseEnglishRange,
    readClock,
} from "../utils/natural-language.util.js";
import { adjacentOccurrence } from "../utils/recurrence.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import { startOfCivilDay } from "../utils/wall-time.util.js";
import type { ParseNaturalRecurrenceArgumentsType } from "./parse-natural-recurrence.type.js";

/** Longer text is not a recurrence phrase. */
const maximumTextLength = 200;

const weekdays = /* @__PURE__ */ (() =>
    longWeekdayNames.map((name) => name.toLowerCase()))();

/** The words that name a position in a month. */
const ordinals: Readonly<Record<string, number>> = {
    first: 1,
    "1st": 1,
    second: 2,
    "2nd": 2,
    third: 3,
    "3rd": 3,
    fourth: 4,
    "4th": 4,
    fifth: 5,
    "5th": 5,
    last: -1,
};

/** The frequency each one-word form and each unit names. */
const frequencies = {
    daily: "daily",
    weekly: "weekly",
    monthly: "monthly",
    yearly: "yearly",
    annually: "yearly",
    day: "daily",
    week: "weekly",
    month: "monthly",
    year: "yearly",
} as const;

/** What a phrase says about how a rule repeats. */
type PatternType = Pick<
    RecurrenceRuleType,
    "frequency" | "interval" | "byWeekday" | "byMonthDay"
>;

/** A wall clock time. */
type ClockType = { hour: number; minute: number };

/**
 * Reads an English phrase that says how something repeats into a recurrence
 * rule.
 *
 * The call takes the phrase itself or one arguments object. The phrase is
 * one of these, in any case:
 *
 * - `daily`, `weekly`, `monthly`, `yearly`, or `annually`
 * - `every day`, `every 3 weeks`, `every other month`, `every year`
 * - `every weekday`, `weekdays`, `every weekend`
 * - `every Monday`, `every Monday and Thursday`
 * - `weekly on Friday`, `every 2 weeks on Monday and Thursday`
 * - `monthly on the 15th`, `every month on the 1st and 15th`,
 *   `monthly on the last day`
 * - `every last Friday of the month`, `last Friday of every month`,
 *   `first Monday of every month`, `monthly on the second Tuesday`
 *
 * `each` can stand for `every`. It can be followed by `at` and a clock, such
 * as `at 9am`, `at 17:30`, or `at noon`, and then by `until` and a day, such
 * as `until 31 Dec 2026`. The day is read as `parseNaturalDate` reads it,
 * from `start` on, and is included. A named week or month, such as
 * `until next month`, is its first day, and a length in days, weeks, months,
 * or years, such as `until in 3 days`, is the day it reaches. A clock,
 * `now`, and a length in hours or minutes name no whole day.
 *
 * The `start` of the rule is its first occurrence on or after the `start`
 * argument, on the wall clock of `timeZone`, so the rule carries the clock.
 * The weeks or months that an interval skips are counted from the `start`
 * argument. A bare hour, as in `at 5`, is on the 24-hour clock. Without a
 * clock the time of the argument `start` is kept. The default and a date-only
 * string mean midnight. A day whose clocks skip the time asked for is not
 * taken as the first occurrence, so the rule keeps that time.
 * Other text, a phrase with no occurrence, such as an
 * `until` before the start, or an unusable `start` or `timeZone` gives
 * `undefined`, and so does a text of more than 200 characters. Nothing throws
 * and no input is mutated.
 *
 * @returns The rule, or `undefined` when the phrase is not recognized.
 * @example
 * parseNaturalRecurrence({
 *   text: "every weekday at 9am",
 *   start: "2026-11-28T00:00:00Z",
 *   timeZone: "UTC",
 * })?.start.toISOString() // "2026-11-30T09:00:00.000Z"
 * parseNaturalRecurrence({
 *   text: "every last friday of the month",
 *   start: "2026-11-01T00:00:00Z",
 *   timeZone: "UTC",
 * })?.byWeekday // [{ weekday: 5, occurrence: -1 }]
 * parseNaturalRecurrence("now and then") // undefined
 * @see {@link listRecurrenceOccurrences} Lists the instants of the rule.
 * @see {@link describeRecurrenceRule} Writes the rule in English.
 * @see {@link formatRecurrenceRule} Writes the rule as RFC 5545 text.
 * @see {@link parseNaturalDate} Reads one date from English.
 */
export function parseNaturalRecurrence(
    input: string | ParseNaturalRecurrenceArgumentsType,
): RecurrenceRuleType | undefined {
    const {
        text,
        start: startInput,
        timeZone: timeZoneOption,
    }: ParseNaturalRecurrenceArgumentsType = isArgumentsObject(input)
        ? input
        : { text: input };
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined || text.length > maximumTextLength) {
        return undefined;
    }

    // A dot inside a number stays, so `1.5 weeks` is not read as 15 weeks.
    const words = text
        .toLowerCase()
        .replace(/\.(?!\d)/g, "")
        .replace(/\s+/g, " ")
        .replace(/ ?, ?(?=(?:at|until) )/g, " ")
        .trim();
    const [beforeUntil = "", untilText, ...others] = words.split(" until ");
    if (others.length > 0) return undefined;

    const { phrase, clock, isClockUsable } = splitClock(beforeUntil);
    const pattern = readPattern(
        phrase.replace(/ ?(?:,|&) ?/g, " and ").replace(/ and +and /g, " and "),
    );
    if (pattern === undefined || !isClockUsable) return undefined;

    // Without a clock, the default and a date-only string ask for midnight.
    const askedClock =
        clock ??
        (startInput === undefined || isDateOnly(startInput)
            ? { hour: 0, minute: 0 }
            : undefined);
    const from = readFrom({ startInput, hasClock: !!clock, timeZone });
    if (from === undefined) return undefined;

    const until =
        untilText === undefined
            ? undefined
            : readUntil({ text: untilText, from, timeZone });
    if (untilText !== undefined && until === undefined) return undefined;

    const rule: RecurrenceRuleType = {
        // A clock is on a whole second, so the rule must not carry a fraction.
        start: new Date(
            askedClock === undefined ? from : Math.floor(from / 1_000) * 1_000,
        ),
        timeZone,
        ...pattern,
        ...(until === undefined ? {} : { until }),
    };
    const first = adjacentOccurrence({
        rule: {
            ...rule,
            // The search passes over a day that skips this time.
            ...(askedClock === undefined
                ? {}
                : {
                      byHour: [askedClock.hour],
                      byMinute: [askedClock.minute],
                      bySecond: [0],
                  }),
        },
        now: from,
        direction: 1,
        includeNow: true,
    });
    if (first === undefined) return undefined;

    return { ...rule, start: first };
}

/**
 * Takes `at 9am` off the end of a phrase.
 *
 * @returns The rest, the clock, and whether what followed `at` is a clock.
 */
function splitClock(text: string): {
    phrase: string;
    clock: ClockType | undefined;
    isClockUsable: boolean;
} {
    const at = text.lastIndexOf(" at ");
    if (at < 0) return { phrase: text, clock: undefined, isClockUsable: true };

    const minutes = readClock(text.slice(at + " at ".length));

    return {
        phrase: text.slice(0, at),
        clock:
            minutes === undefined
                ? undefined
                : { hour: Math.floor(minutes / 60), minute: minutes % 60 },
        isClockUsable: minutes !== undefined,
    };
}

/** Reads the words that say how often and on which days. */
function readPattern(phrase: string): PatternType | undefined {
    if (
        /^(?:(?:every|each) )?weekdays$|^(?:every|each) weekday$/.test(phrase)
    ) {
        return weeklyOn([1, 2, 3, 4, 5]);
    }
    if (/^(?:every|each) weekend(?: day)?$|^weekends$/.test(phrase)) {
        return weeklyOn([6, 7]);
    }

    return (
        readOrdinalPattern(phrase) ??
        readFrequencyPattern(phrase) ??
        readWeekdayPattern(phrase)
    );
}

/** Reads `every last friday of the month`, `first monday of every month`, and `monthly on the second tuesday`. */
function readOrdinalPattern(phrase: string): PatternType | undefined {
    const match =
        /^(?:(every|each|monthly on(?: the)?|every month on(?: the)?|the) )?(\w+) (\w+)( (?:of|in) (?:the|every|each) month)?$/.exec(
            phrase,
        );
    if (match === null) return undefined;

    const [, lead = "", ordinal = "", name = "", ofMonth] = match;
    const occurrence = Object.hasOwn(ordinals, ordinal)
        ? ordinals[ordinal]
        : undefined;
    const weekday = weekdays.indexOf(name) + 1;
    // `every second monday` can also mean every other week.
    // Without `monthly on`, only `of the month` says it is not about weeks.
    const isAmbiguous = !lead.includes("month") && ofMonth === undefined;
    if (occurrence === undefined || weekday === 0 || isAmbiguous) {
        return undefined;
    }

    return {
        frequency: "monthly",
        byWeekday: [{ weekday: weekday as WeekdayType, occurrence }],
    };
}

/** Reads `daily`, `every 2 weeks on monday`, and `monthly on the 15th`. */
function readFrequencyPattern(phrase: string): PatternType | undefined {
    const match =
        /^(?:(daily|weekly|monthly|yearly|annually)|(?:every|each) (?:(\d{1,4}|other) )?(day|week|month|year)s?)(?: on (.+))?$/.exec(
            phrase,
        );
    if (match === null) return undefined;

    const [, word, amount, unit, days] = match;
    const frequency = frequencies[(word ?? unit) as keyof typeof frequencies];
    const interval = amount === "other" ? 2 : Number(amount ?? 1);
    if (interval === 0) return undefined;

    const pattern: PatternType = {
        frequency,
        ...(interval === 1 ? {} : { interval }),
    };
    if (days === undefined) return pattern;

    if (frequency === "weekly") {
        const byWeekday = readWeekdayList(days);

        return byWeekday && { ...pattern, byWeekday };
    }
    if (frequency === "monthly") {
        const byMonthDay = readMonthDays(days);

        return byMonthDay && { ...pattern, byMonthDay };
    }

    return undefined;
}

/** Reads `every monday and thursday`. */
function readWeekdayPattern(phrase: string): PatternType | undefined {
    const match = /^(?:every|each) (.+)$/.exec(phrase);
    const byWeekday = match?.[1] ? readWeekdayList(match[1]) : undefined;

    return byWeekday && { frequency: "weekly", byWeekday };
}

/** Reads `monday and thursday`, in week order and each day once. */
function readWeekdayList(text: string): RecurrenceWeekdayType[] | undefined {
    const days = text
        .split(" and ")
        .map((name) => weekdays.indexOf(name.replace(/s$/, "")) + 1);
    if (days.includes(0)) return undefined;

    return weekdayItems([...new Set(days)].sort((a, b) => a - b));
}

/** Reads `the 15th`, `the 1st and 15th`, and `the last day`. */
function readMonthDays(text: string): number[] | undefined {
    if (!text.startsWith("the ")) return undefined;

    const days = text
        .slice("the ".length)
        .split(" and ")
        .map((item) => {
            const words = item.replace(/^the /, "");
            if (words === "last day") return -1;

            const match = /^(\d{1,2})(?:st|nd|rd|th)$/.exec(words);
            const day = Number(match?.[1] ?? 0);

            return day <= 31 ? day : 0;
        });

    return days.includes(0) ? undefined : [...new Set(days)];
}

/** A weekly pattern on ISO weekdays. */
function weeklyOn(days: readonly number[]): PatternType {
    return {
        frequency: "weekly",
        byWeekday: weekdayItems(days),
    };
}

/** ISO weekday numbers as the weekdays of a rule. */
function weekdayItems(days: readonly number[]): RecurrenceWeekdayType[] {
    return days.map((weekday) => ({ weekday: weekday as WeekdayType }));
}

/** Whether a start names a day and no time. */
function isDateOnly(
    value: ParseNaturalRecurrenceArgumentsType["start"],
): boolean {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** The instant the rule may start from: the argument, now, or the start of today. */
function readFrom({
    startInput,
    hasClock,
    timeZone,
}: {
    startInput: ParseNaturalRecurrenceArgumentsType["start"];
    hasClock: boolean;
    timeZone: string;
}): number | undefined {
    if (startInput !== undefined) {
        return readDateInput({ value: startInput, timeZone })?.getTime();
    }

    const now = Date.now();
    if (hasClock) return now;

    return startOfCivilDay({
        date: readDateParts({ epochMilliseconds: now, timeZone }),
        timeZone,
    });
}

/** The last instant of the day the words after `until` name. */
function readUntil({
    text,
    from,
    timeZone,
}: {
    text: string;
    from: number;
    timeZone: string;
}): Date | undefined {
    const words = text.replace(/[\s,]+/g, " ").trim();
    // These name a moment, even when it falls on midnight.
    if (/^now$|(?:hour|hr|minute|min)s?(?: |$)/.test(words)) return undefined;

    const day = parseEnglishRange({
        text: words,
        now: from,
        timeZone,
        preferFuture: true,
    });
    // A named week or month is its first day, as `parseNaturalDate` reads it.
    const isNamedPeriod =
        /^(?:this|next|last) (?:weekend|week|month|quarter|year)$/.test(words);
    if (day === undefined || (day.end !== undefined && !isNamedPeriod)) {
        return undefined;
    }

    const parts = readDateParts({
        epochMilliseconds: day.date.getTime(),
        timeZone,
    });
    // A length from now keeps the clock of `from`, so only its day counts.
    const isDayLength =
        /^(?:in )?(?:\d+|an?) (?:day|week|month|year)s?(?: ago| from now)?$/.test(
            words,
        );
    // Any other phrase with a clock names no whole day.
    if (
        !isDayLength &&
        startOfCivilDay({ date: parts, timeZone }) !== day.date.getTime()
    ) {
        return undefined;
    }

    return new Date(
        startOfCivilDay({
            date: addGregorianDays({ ...parts, dayCount: 1 }),
            timeZone,
        }) - 1,
    );
}
