import type {
    RecurrenceFrequencyType,
    RecurrenceRuleType,
    RecurrenceWeekdayType,
} from "../types/recurrence.type.js";
import type { DatePartsType, WeekdayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { createDayClock } from "./civil-day.util.js";
import type { DayClockType } from "./civil-day.util.js";
import { dateFromInstant } from "./date-input.util.js";
import { isDateValue } from "./date-value.util.js";
import {
    formatIcsDates,
    formatIcsStamp,
    isWallTimeOf,
    parseIcsStamp,
} from "./ics-date.util.js";
import { isIntegerList, rangeOf } from "./integer-list.util.js";
import {
    daysInGregorianMonth,
    gregorianDateFromDayNumber,
    gregorianDayNumber,
    isGregorianLeapYear,
    millisecondOfDay as readMillisecondOfDay,
    weekdayOfDay,
} from "./gregorian.util.js";
import {
    isAcceptedTimeZone,
    maximumEpochMilliseconds,
    maximumZoneCacheSize,
    offsetMillisecondsAt,
    parseFixedOffsetMinutes,
    readDateParts,
    resolveTimeZone,
} from "./time-zone.util.js";
import { startOfCivilDay } from "./wall-time.util.js";
import { weekOfDate } from "./week.util.js";

const frequencies: readonly RecurrenceFrequencyType[] = [
    "yearly",
    "monthly",
    "weekly",
    "daily",
    "hourly",
    "minutely",
    "secondly",
];
export const weekdayTokens = [
    "MO",
    "TU",
    "WE",
    "TH",
    "FR",
    "SA",
    "SU",
] as const;

/** The longest one period of each frequency lasts, in milliseconds. */
const periodMilliseconds: Readonly<Record<RecurrenceFrequencyType, number>> =
    /* @__PURE__ */ (() => ({
        yearly: 366 * MILLISECONDS_PER_DAY,
        monthly: 31 * MILLISECONDS_PER_DAY,
        weekly: 7 * MILLISECONDS_PER_DAY,
        daily: MILLISECONDS_PER_DAY,
        hourly: 3_600_000,
        minutely: 60_000,
        secondly: 1_000,
    }))();

/**
 * How far next and previous search, in milliseconds. This is 400 Gregorian
 * years, a whole number of weeks, so every date and weekday pattern of a
 * rule with an interval of one comes round inside it.
 */
const searchHorizon = /* @__PURE__ */ (() => 146_097 * MILLISECONDS_PER_DAY)();

/**
 * The parts a frequency cannot take, from the RFC 5545 table. `BYDAY` with
 * a number is checked separately.
 */
const forbiddenParts: Readonly<
    Record<RecurrenceFrequencyType, readonly (keyof RecurrenceRuleType)[]>
> = {
    yearly: [],
    monthly: ["byWeekNumber", "byYearDay"],
    weekly: ["byWeekNumber", "byYearDay", "byMonthDay"],
    daily: ["byWeekNumber", "byYearDay"],
    hourly: ["byWeekNumber"],
    minutely: ["byWeekNumber"],
    secondly: ["byWeekNumber"],
};

/** The limits of each list part. A list that allows negative values never allows `0`. */
const listLimits = {
    byMonth: { minimum: 1, maximum: 12 },
    byWeekNumber: { minimum: -53, maximum: 53 },
    byYearDay: { minimum: -366, maximum: 366 },
    byMonthDay: { minimum: -31, maximum: 31 },
    byHour: { minimum: 0, maximum: 23 },
    byMinute: { minimum: 0, maximum: 59 },
    bySecond: { minimum: 0, maximum: 59 },
    bySetPosition: { minimum: -366, maximum: 366 },
} as const;

type ListPartType = keyof typeof listLimits;

/** Every field of a rule, in the order a rule is read. */
const ruleKeys = /* @__PURE__ */ (() =>
    [
        "start",
        "timeZone",
        "frequency",
        "interval",
        "count",
        "until",
        "weekStart",
        ...(Object.keys(listLimits) as ListPartType[]),
        "byWeekday",
        "additionalDates",
        "excludedDates",
    ] as const)();

type RuleContextType = {
    rule: RecurrenceRuleType;
    timeZone: string;
    interval: number;
    /** The start as an instant. */
    start: number;
    /** The length of a step in elapsed time, for an hourly, minutely, or secondly rule. */
    step: number | undefined;
    /** The local fields of the start. */
    anchor: DatePartsType;
    /** The local day of the start, counted from 1970-01-01. */
    anchorDay: number;
    excluded: ReadonlySet<number>;
    /** Converts civil days of the zone to instants. */
    clock: DayClockType;
    /** What a local day holds, by day number, once it has been worked out. */
    days: Map<number, DayStepsType>;
    /** The first instant of each local day that has been needed. */
    dayStarts: Map<number, number>;
    /** How many steps pass the time limits, by time of the first step and number of steps. */
    passingSteps: Map<string, number>;
    /** The steps a rule with a set position has read in this call, up to {@link maximumSetPositionSteps}. */
    setPositionSteps: number;
    /** Whether the set-position step bound was passed. */
    setPositionExceeded: boolean;
};

/** The steps of one local day, split where the zone offset changes. */
type DayStepsType = {
    dayEnd: number;
    parts: { first: number; steps: number; firstTime: number }[];
    /** The occurrences the day holds, when no step is cut off by the start. */
    total: number;
};

/**
 * Parses an RFC 5545 rule with DTSTART, RRULE, RDATE, and EXDATE.
 *
 * `RSCALE` and `SKIP` are not supported. Text that uses either, repeats a
 * part, or has anything the rule check refuses returns `undefined`. A
 * floating start is stored without a time zone.
 */
export function parseRecurrenceText({
    value,
}: {
    value: string;
}): RecurrenceRuleType | undefined {
    // A line folded as RFC 5545 section 3.1 says, with a space or tab at the
    // start of its continuation, is one line.
    const lines = value
        .replace(/\r?\n[ \t]/g, "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    const named = (name: string): string[] =>
        lines.filter((line) => lineName(line) === name);
    const [startLine, ...extraStarts] = named("DTSTART");
    const [ruleLine, ...extraRules] = named("RRULE");
    if (
        startLine === undefined ||
        ruleLine === undefined ||
        extraStarts.length > 0 ||
        extraRules.length > 0 ||
        lines.length !== 2 + named("RDATE").length + named("EXDATE").length ||
        !/^RRULE:/i.test(ruleLine)
    ) {
        return undefined;
    }

    const parsedStart = parseDateLine({
        line: startLine,
        timeZone: undefined,
    });
    const start = parsedStart?.dates[0];
    if (
        parsedStart === undefined ||
        start === undefined ||
        parsedStart.dates.length !== 1
    ) {
        return undefined;
    }
    // RFC 5545 forbids a TZID on a UTC start. The two can repeat at different
    // times after a clock change, and the text does not say which one is meant.
    if (parsedStart.timeZone !== undefined && startLine.endsWith("Z")) {
        return undefined;
    }

    const rule: Record<string, unknown> = { start };
    if (parsedStart.timeZone !== undefined) {
        rule.timeZone = parsedStart.timeZone;
    }

    const isTimed = startLine.slice(startLine.indexOf(":") + 1).includes("T");
    const parts = ruleLine.slice(ruleLine.indexOf(":") + 1).split(";");
    const names = new Set<string>();
    for (const part of parts) {
        const match = /^([A-Za-z]+)=(.+)$/.exec(part);
        const name = match?.[1]?.toUpperCase();
        // A date as the `UNTIL` of a timed start covers that whole day.
        const raw =
            name === "UNTIL" && isTimed && isDateStamp(match?.[2] ?? "")
                ? `${match?.[2]}T235959`
                : (match?.[2] as string);
        if (
            match === null ||
            name === undefined ||
            names.has(name) ||
            !applyPart({
                rule,
                name,
                raw,
                timeZone: parsedStart.timeZone ?? "UTC",
            })
        ) {
            return undefined;
        }

        names.add(name);
    }

    const excludedDays: number[] = [];
    for (const [name, key] of [
        ["RDATE", "additionalDates"],
        ["EXDATE", "excludedDates"],
    ] as const) {
        const dates: Date[] = [];
        for (const line of named(name)) {
            const parsed = parseDateLine({
                line,
                timeZone: parsedStart.timeZone,
            });
            if (parsed === undefined) return undefined;

            const stamps = line.slice(line.indexOf(":") + 1).split(",");
            parsed.dates.forEach((date, index) => {
                const stamp = stamps[index] as string;
                if (name === "EXDATE" && isTimed && isDateStamp(stamp)) {
                    const day = parseStamp({ stamp, timeZone: "UTC" }) as Date;
                    excludedDays.push(day.getTime());
                } else {
                    dates.push(date);
                }
            });
        }

        if (dates.length > 0) rule[key] = dates;
    }

    return isRecurrenceRule(rule as RecurrenceRuleType)
        ? excludeDays({
              rule: rule as RecurrenceRuleType,
              days: excludedDays,
          })
        : undefined;
}

/** @returns The letters a line starts with, in upper case. */
function lineName(line: string): string {
    return /^[A-Za-z]*/.exec(line)?.[0].toUpperCase() ?? "";
}

/**
 * Reads a `DTSTART`, `RDATE`, or `EXDATE` line.
 *
 * @returns The dates and the line's zone, or `undefined` when the line is
 * not supported. `PERIOD` values and unknown parameters are not supported.
 */
function parseDateLine({
    line,
    timeZone,
}: {
    line: string;
    timeZone: string | undefined;
}): { dates: Date[]; timeZone?: string } | undefined {
    const colon = line.indexOf(":");
    if (colon <= 0) return undefined;
    const head = line.slice(0, colon);
    const value = line.slice(colon + 1);
    if (value.length === 0 || value.includes(":")) return undefined;
    const [name = "", ...parameters] = head.split(";");
    if (!/^[A-Za-z]+$/.test(name)) return undefined;

    let zone: string | undefined;
    const parameterNames = new Set<string>();
    for (const parameter of parameters) {
        const [, key = "", parameterValue = ""] =
            /^([A-Za-z]+)=([^:;,=]+)$/.exec(parameter) ?? [];
        const parameterName = key.toUpperCase();
        if (parameterNames.has(parameterName)) return undefined;

        parameterNames.add(parameterName);
        if (parameterName === "TZID" && isAcceptedTimeZone(parameterValue)) {
            zone = parameterValue;
        } else if (
            parameterName !== "VALUE" ||
            !/^DATE(?:-TIME)?$/i.test(parameterValue)
        ) {
            return undefined;
        }
    }

    const dates: Date[] = [];
    for (const stamp of value.split(",")) {
        const date = parseStamp({
            stamp,
            timeZone: zone ?? timeZone ?? "UTC",
        });
        if (date === undefined) return undefined;

        dates.push(date);
    }

    return zone === undefined ? { dates } : { dates, timeZone: zone };
}

/** Whether a stamp names a day and no time. */
function isDateStamp(stamp: string): boolean {
    return /^\d{8}$/.test(stamp);
}

/**
 * Excludes every occurrence of a rule on the given days of its zone, as an
 * `EXDATE` with a date does for a timed series.
 *
 * Each day is written as its UTC midnight.
 *
 * @returns The rule, or `undefined` when more than 100,000 occurrences lie from the first of the days to the last.
 */
export function excludeDays({
    rule,
    days,
}: {
    rule: RecurrenceRuleType;
    days: readonly number[];
}): RecurrenceRuleType | undefined {
    if (days.length === 0) return rule;

    const timeZone = rule.timeZone ?? "UTC";
    const startOfDay = (day: number): number => {
        const date = new Date(day);

        return startOfCivilDay({
            date: {
                year: date.getUTCFullYear(),
                month: date.getUTCMonth() + 1,
                day: date.getUTCDate(),
            },
            timeZone,
        });
    };
    const ordered = [...days].sort((first, second) => first - second);
    const occurrences = occurrencesBetween({
        rule,
        start: startOfDay(ordered[0] as number),
        end: startOfDay(
            (ordered[ordered.length - 1] as number) + MILLISECONDS_PER_DAY,
        ),
        limit: 100_000,
    });
    if (occurrences === undefined) return undefined;

    const excluded = new Set(days);
    const onDays = occurrences.filter((occurrence) =>
        excluded.has(
            gregorianDayNumber(
                readDateParts({
                    epochMilliseconds: occurrence.getTime(),
                    timeZone,
                }),
            ) * MILLISECONDS_PER_DAY,
        ),
    );

    return onDays.length === 0
        ? rule
        : {
              ...rule,
              excludedDates: (rule.excludedDates ?? []).concat(onDays),
          };
}

/** Writes a rule as RFC 5545 text. */
export function formatRecurrenceText(
    rule: RecurrenceRuleType,
): string | undefined {
    // RFC 5545 names a zone only by TZID, which a fixed offset is not, so the
    // text could not be read back. UTC is written as `Z` stamps, because a
    // UTC stamp must not carry a TZID.
    if (
        rule.timeZone !== undefined &&
        parseFixedOffsetMinutes(rule.timeZone) !== undefined
    ) {
        return undefined;
    }

    const zone = rule.timeZone === "UTC" ? undefined : rule.timeZone;
    const instant = rule.start.getTime();
    // A series repeats at the wall time of its start, which cannot name the
    // second pass of an hour that the clocks repeat.
    if (zone !== undefined && !isWallTimeOf({ instant, timeZone: zone })) {
        return undefined;
    }

    const start = formatIcsStamp({
        instant,
        timeZone: zone ?? "UTC",
    });
    if (start === undefined) return undefined;

    const lines = [
        zone === undefined
            ? `DTSTART:${start}Z`
            : `DTSTART;TZID=${zone}:${start}`,
    ];
    const parts = [`FREQ=${rule.frequency.toUpperCase()}`];
    if ((rule.interval ?? 1) !== 1) {
        parts.push(`INTERVAL=${rule.interval}`);
    }

    if (rule.count !== undefined) {
        parts.push(`COUNT=${rule.count}`);
    }

    if (rule.until !== undefined) {
        const until = formatIcsStamp({
            instant: rule.until.getTime(),
            timeZone: "UTC",
        });
        if (until === undefined) return undefined;

        parts.push(`UNTIL=${until}Z`);
    }

    if (rule.weekStart !== undefined && rule.weekStart !== 1) {
        parts.push(`WKST=${weekdayTokens[rule.weekStart - 1]}`);
    }

    pushList({ parts, name: "BYMONTH", values: rule.byMonth });
    pushList({ parts, name: "BYWEEKNO", values: rule.byWeekNumber });
    pushList({ parts, name: "BYYEARDAY", values: rule.byYearDay });
    pushList({ parts, name: "BYMONTHDAY", values: rule.byMonthDay });
    if (rule.byWeekday !== undefined) {
        parts.push(`BYDAY=${rule.byWeekday.map(formatWeekday).join(",")}`);
    }

    pushList({ parts, name: "BYHOUR", values: rule.byHour });
    pushList({ parts, name: "BYMINUTE", values: rule.byMinute });
    pushList({ parts, name: "BYSECOND", values: rule.bySecond });
    pushList({ parts, name: "BYSETPOS", values: rule.bySetPosition });
    lines.push(`RRULE:${parts.join(";")}`);
    for (const [name, dates] of [
        ["RDATE", rule.additionalDates],
        ["EXDATE", rule.excludedDates],
    ] as const) {
        if (dates !== undefined && dates.length > 0) {
            const line = formatIcsDates({
                name,
                instants: dates.map((date) => date.getTime()),
                form: {
                    kind: zone === undefined ? "utc" : "local",
                    timeZone: zone ?? "UTC",
                },
            });
            if (line === undefined) return undefined;

            lines.push(line);
        }
    }

    return lines.join("\n");
}

/**
 * Checks a rule argument.
 *
 * A rule must follow RFC 5545: parts the frequency does not allow, a
 * `COUNT` together with an `UNTIL`, and values out of range are refused.
 *
 * Each field is read once, into a plain object, so a rule whose fields are
 * getters, or a class instance, is read the same as an object literal.
 *
 * @returns The rule's fields, or `undefined` when it is not a usable rule.
 */
export function readRecurrenceRule({
    rule,
}: {
    rule: RecurrenceRuleType;
}): RecurrenceRuleType | undefined {
    const fields: Record<string, unknown> = {};
    for (const key of ruleKeys) {
        const value = rule[key];
        if (value !== undefined) fields[key] = value;
    }

    const { timeZone } = fields;
    if (
        timeZone !== undefined &&
        resolveTimeZone({ timeZone: timeZone as string }) === undefined
    ) {
        return undefined;
    }

    return isRecurrenceRule(fields as RecurrenceRuleType)
        ? (fields as RecurrenceRuleType)
        : undefined;
}

/**
 * Occurrences inside a half-open interval.
 *
 * @returns The occurrences, oldest first, or `undefined` when more than `limit` occurrences fall in the interval or a set position needs more than a million steps.
 */
export function occurrencesBetween({
    rule,
    start,
    end,
    limit,
}: {
    rule: RecurrenceRuleType;
    start: number;
    end: number;
    limit: number;
}): Date[] | undefined {
    const inside = occurrencesInWindow({
        context: createContext({ rule }),
        from: start,
        to: end,
        maximum: limit + 1,
    });
    if (inside === undefined || inside.length > limit) return undefined;

    return inside.map((instant) => new Date(instant));
}

/**
 * The next or previous occurrence.
 *
 * The search starts at `now`, or at the start of the rule when that is later,
 * and covers 400 years, times the interval for a daily or longer rule, up to
 * the range of `Date`. An additional date is found at any distance. A rule
 * with `COUNT` is counted from its start.
 *
 * @returns The occurrence, or `undefined` when the rule has none in that direction.
 */
export function adjacentOccurrence({
    rule,
    now,
    direction,
    includeNow,
}: {
    rule: RecurrenceRuleType;
    now: number;
    direction: 1 | -1;
    includeNow: boolean;
}): Date | undefined {
    const context = createContext({ rule });
    // An interval stretches what a search has to cover, up to the Date range.
    const horizon =
        searchHorizon * (context.step === undefined ? context.interval : 1);
    const extras = (rule.additionalDates ?? [])
        .map((date) => date.getTime())
        .filter(
            (instant) =>
                instant >= context.start && !context.excluded.has(instant),
        )
        .sort(ascending);
    if (direction > 0) {
        const from = Math.max(now + (includeNow ? 0 : 1), context.start);
        // An extra date is an occurrence however far away it is, so the search
        // ends there and falls back to it.
        const extra = extras.find((instant) => instant >= from);
        const found = occurrencesInWindow({
            context,
            from,
            to: Math.min(from + horizon, extra ?? Number.POSITIVE_INFINITY),
            maximum: 1,
        });
        if (found === undefined) return undefined;

        const [first = extra] = found;

        return first === undefined ? undefined : new Date(first);
    }

    const wanted = now + (includeNow ? 1 : 0);
    const upper = Math.min(
        wanted,
        rule.until === undefined ? wanted : rule.until.getTime() + 1,
    );
    const extra = extras.filter((instant) => instant < wanted).pop();
    const floor = Math.max(
        rule.count === undefined ? upper - horizon : context.start,
        extra ?? context.start,
        context.start,
    );

    // A calendar rule with COUNT is counted from its start in one pass.
    const wholeSpan = rule.count !== undefined && context.step === undefined;
    let size = wholeSpan
        ? upper - floor
        : context.interval * periodMilliseconds[rule.frequency];
    let high = upper;
    while (high > floor) {
        const low = Math.max(floor, high - size);
        const found = occurrencesInWindow({
            context,
            from: low,
            to: high,
            maximum: Number.POSITIVE_INFINITY,
            keepLast: true,
        });
        if (found === undefined) return undefined;

        const last = found[found.length - 1];
        if (last !== undefined) return new Date(last);

        high = low;
        size *= 2;
    }

    return extra === undefined ? undefined : new Date(extra);
}

/**
 * Reads one `RRULE` part into `rule`.
 *
 * @returns `false` when the part is not valid.
 */
function applyPart({
    rule,
    name,
    raw,
    timeZone,
}: {
    rule: Record<string, unknown>;
    name: string;
    raw: string;
    timeZone: string;
}): boolean {
    if (name === "FREQ") {
        const frequency = raw.toLowerCase();
        if (!frequencies.includes(frequency as RecurrenceFrequencyType)) {
            return false;
        }

        rule.frequency = frequency;
        return true;
    }

    if (name === "INTERVAL" || name === "COUNT") {
        if (!/^\d+$/.test(raw)) return false;

        rule[name === "COUNT" ? "count" : "interval"] = Number(raw);
        return true;
    }

    if (name === "UNTIL") {
        const until = parseStamp({ stamp: raw, timeZone });
        rule.until = until;
        return until !== undefined;
    }

    if (name === "WKST") {
        const weekStart = weekdayToken(raw);
        rule.weekStart = weekStart;
        return weekStart !== undefined;
    }

    if (name === "BYDAY") {
        const weekdays = raw.split(",").map(parseWeekdayToken);
        rule.byWeekday = weekdays;
        return weekdays.every((weekday) => weekday !== undefined);
    }

    const keys: Readonly<Record<string, ListPartType>> = {
        BYMONTH: "byMonth",
        BYWEEKNO: "byWeekNumber",
        BYYEARDAY: "byYearDay",
        BYMONTHDAY: "byMonthDay",
        BYHOUR: "byHour",
        BYMINUTE: "byMinute",
        BYSECOND: "bySecond",
        BYSETPOS: "bySetPosition",
    };
    const key = keys[name];
    if (key === undefined || !/^[+-]?\d+(?:,[+-]?\d+)*$/.test(raw)) {
        return false;
    }

    rule[key] = raw.split(",").map(Number);

    return true;
}

/** Adds `NAME=1,2` when the rule has values for it. */
function pushList({
    parts,
    name,
    values,
}: {
    parts: string[];
    name: string;
    values: readonly number[] | undefined;
}): void {
    if (values !== undefined && values.length > 0) {
        parts.push(`${name}=${values.join(",")}`);
    }
}

/** `MO`, or `2MO` for a weekday with an occurrence. */
function formatWeekday(weekday: RecurrenceWeekdayType): string {
    const token = weekdayTokens[weekday.weekday - 1] as string;

    return weekday.occurrence === undefined
        ? token
        : `${weekday.occurrence}${token}`;
}

/** `YYYYMMDD` or `YYYYMMDDTHHMMSS` with an optional `Z`. */
function parseStamp({
    stamp,
    timeZone,
}: {
    stamp: string;
    timeZone: string;
}): Date | undefined {
    // The rule text is read by its `T` and `Z`, so those must be capitals.
    return /[a-z]/.test(stamp) ? undefined : parseIcsStamp({ stamp, timeZone });
}

/** @returns The weekday of `MO` or `-1MO`, or `undefined`. */
function parseWeekdayToken(token: string): RecurrenceWeekdayType | undefined {
    const match = /^([+-]?\d{1,2})?(MO|TU|WE|TH|FR|SA|SU)$/i.exec(token);
    if (match === null) return undefined;

    const weekday = weekdayToken(match[2] as string) as WeekdayType;

    if (match[1] === undefined) return { weekday };

    return { weekday, occurrence: Number(match[1]) };
}

/** @returns The ISO weekday, or `undefined`. */
function weekdayToken(token: string): WeekdayType | undefined {
    const index = weekdayTokens.indexOf(
        token.toUpperCase() as (typeof weekdayTokens)[number],
    );

    return index < 0 ? undefined : ((index + 1) as WeekdayType);
}

/** Whether an object is a rule that follows RFC 5545. */
function isRecurrenceRule(rule: RecurrenceRuleType): boolean {
    const { frequency, count, until, byWeekday } = rule;
    // A month holds at most five of a weekday, a year at most fifty-three.
    const ordinalLimit =
        frequency === "yearly" && rule.byMonth === undefined ? 53 : 5;
    const ordinalsAllowed =
        (frequency === "monthly" || frequency === "yearly") &&
        rule.byWeekNumber === undefined;

    return (
        frequencies.includes(frequency) &&
        isRealDate(rule.start) &&
        (until === undefined || (isRealDate(until) && count === undefined)) &&
        (
            [
                ["interval", 1],
                ["count", 1],
                ["weekStart", 1, 7],
            ] as const
        ).every(
            ([key, minimum, maximum]) =>
                rule[key] === undefined ||
                isInteger(rule[key], minimum, maximum),
        ) &&
        (["additionalDates", "excludedDates"] as const).every(
            (key) => rule[key] === undefined || rule[key].every(isRealDate),
        ) &&
        forbiddenParts[frequency].every((key) => rule[key] === undefined) &&
        (
            Object.entries(listLimits) as [
                ListPartType,
                (typeof listLimits)[ListPartType],
            ][]
        ).every(
            ([key, limits]) =>
                rule[key] === undefined ||
                isIntegerList({ value: rule[key], ...limits }),
        ) &&
        (byWeekday === undefined ||
            (byWeekday.length > 0 &&
                byWeekday.every(
                    (item) =>
                        isInteger(item.weekday, 1, 7) &&
                        (item.occurrence === undefined ||
                            (ordinalsAllowed &&
                                isIntegerList({
                                    value: [item.occurrence],
                                    minimum: -ordinalLimit,
                                    maximum: ordinalLimit,
                                }))),
                ))) &&
        (rule.bySetPosition === undefined ||
            [...Object.keys(listLimits), "byWeekday"].some(
                (key) =>
                    key !== "bySetPosition" &&
                    rule[key as keyof RecurrenceRuleType] !== undefined,
            ))
    );
}

/** Whether `value` is a `Date` with a time in range. */
function isRealDate(value: Date): boolean {
    return isDateValue(value) && dateFromInstant(value.getTime()) !== undefined;
}

/** Whether `value` is an integer from `minimum` through `maximum`. */
function isInteger(
    value: number,
    minimum: number,
    maximum = Number.MAX_SAFE_INTEGER,
): boolean {
    return Number.isSafeInteger(value) && value >= minimum && value <= maximum;
}

/** What a search reads of a rule, worked out once. */
function createContext({
    rule,
}: {
    rule: RecurrenceRuleType;
}): RuleContextType {
    const timeZone = rule.timeZone ?? "UTC";
    const start = rule.start.getTime();
    const anchor = readDateParts({ epochMilliseconds: start, timeZone });
    const unit = elapsedStep(rule.frequency);

    return {
        // A list that names a value twice means the same as one that names it once.
        rule: {
            ...rule,
            ...Object.fromEntries(
                Object.keys(listLimits)
                    .filter((key) => rule[key as ListPartType] !== undefined)
                    .map((key) => [
                        key,
                        [...new Set(rule[key as ListPartType])],
                    ]),
            ),
        },
        timeZone,
        interval: rule.interval ?? 1,
        start,
        step: unit === undefined ? undefined : unit * (rule.interval ?? 1),
        anchor,
        anchorDay: gregorianDayNumber(anchor),
        excluded: new Set(
            (rule.excludedDates ?? []).map((date) => date.getTime()),
        ),
        clock: createDayClock({ timeZone }),
        days: new Map(),
        dayStarts: new Map(),
        passingSteps: new Map(),
        setPositionSteps: 0,
        setPositionExceeded: false,
    };
}

/**
 * @returns The rule's occurrences and extra dates inside `[from, to)`, oldest
 * first, at most `maximum` of them.
 */
function occurrencesInWindow({
    context,
    from,
    to,
    maximum,
    keepLast = false,
}: {
    context: RuleContextType;
    from: number;
    to: number;
    maximum: number;
    keepLast?: boolean;
}): number[] | undefined {
    const { rule, start, excluded } = context;
    const upper = Math.min(
        to,
        maximumEpochMilliseconds + 1,
        rule.until === undefined
            ? Number.POSITIVE_INFINITY
            : rule.until.getTime() + 1,
    );
    if (from > maximumEpochMilliseconds) return [];

    const found =
        rule.frequency === "yearly" ||
        rule.frequency === "monthly" ||
        rule.frequency === "weekly" ||
        rule.frequency === "daily"
            ? calendarOccurrences({ context, from, upper, maximum, keepLast })
            : elapsedOccurrences({ context, from, upper, maximum, keepLast });
    if (context.setPositionExceeded) return undefined;

    for (const date of rule.additionalDates ?? []) {
        const instant = date.getTime();
        if (
            instant >= Math.max(start, from) &&
            instant < to &&
            !excluded.has(instant)
        ) {
            found.push(instant);
        }
    }

    // Sorted, so a repeat is next to the instant it repeats.
    return found
        .sort(ascending)
        .filter((instant, index) => instant !== found[index - 1])
        .slice(0, maximum);
}

/** The occurrences of a rule that keeps the wall clock, period by period. */
function calendarOccurrences({
    context,
    from,
    upper,
    maximum,
    keepLast,
}: {
    context: RuleContextType;
    from: number;
    upper: number;
    maximum: number;
    keepLast: boolean;
}): number[] {
    const { rule, start, excluded, anchor, clock, anchorDay } = context;
    const found: number[] = [];
    if (
        rule.bySetPosition?.every(
            (position) => Math.abs(position) > mostPerPeriod(context),
        )
    ) {
        return found;
    }

    const timesPerDay =
        (rule.byHour?.length ?? 1) *
        (rule.byMinute?.length ?? 1) *
        (rule.bySecond?.length ?? 1);
    const count = rule.count ?? Number.POSITIVE_INFINITY;
    let produced = 0;
    let finished = false;
    /** Takes one occurrence of the rule; `true` when the search is over. */
    const take = (instant: number): boolean => {
        if (
            instant < start ||
            (rule.until !== undefined && instant > rule.until.getTime())
        ) {
            return false;
        }

        produced += 1;
        keepInstant({ context, found, instant, from, upper, keepLast });

        return produced === count;
    };
    let index =
        rule.count === undefined ? firstPeriodIndex({ context, from }) : 0;

    // Where every period holds the same number of days, as for a daily rule on
    // every weekday or a weekly one, and no clock change can cut a day, the periods
    // between the first and the window are counted without being read.
    const daysPerPeriod =
        rule.frequency === "daily"
            ? // Weekdays drop some days of a daily rule.
              Number(rule.byWeekday === undefined)
            : rule.frequency === "weekly"
              ? new Set(
                    (rule.byWeekday ?? [{ weekday: anchor.weekday }]).map(
                        (item) => item.weekday,
                    ),
                ).size
              : 0;
    let canJump =
        rule.count !== undefined &&
        daysPerPeriod > 0 &&
        rule.byMonth === undefined &&
        rule.byMonthDay === undefined &&
        rule.byYearDay === undefined &&
        rule.bySetPosition === undefined &&
        (context.timeZone === "UTC" ||
            parseFixedOffsetMinutes(context.timeZone) !== undefined);
    while (!finished && periodBound({ context, index }) < upper) {
        if (canJump && index === 1) {
            canJump = false;
            const target = Math.max(1, firstPeriodIndex({ context, from }));
            const skipped = (target - 1) * daysPerPeriod * timesPerDay;
            if (produced + skipped < count) {
                produced += skipped;
                index = target;
            }
        }

        if (found.length >= maximum) {
            found.sort(ascending);
            found.length = maximum;
            if (
                periodBound({ context, index }) > (found[maximum - 1] as number)
            ) {
                break;
            }
        }

        const days = daysOfPeriod({ context, index });
        index += 1;
        if (rule.bySetPosition !== undefined) {
            readSetPositionSteps({ context, steps: days.length * timesPerDay });
            if (context.setPositionExceeded) return found;

            const picked = applySetPosition({
                candidates: [
                    ...new Set(days.flatMap(dayInstants(context))),
                ].sort(ascending),
                positions: rule.bySetPosition,
            });
            finished = picked.some(take);
            continue;
        }

        if (keepLast && rule.count === undefined) {
            // Only the last occurrence is wanted, so look from the last day back.
            for (const day of [...days].reverse()) {
                // A day that starts at or after the end holds nothing to keep.
                if ((day - 1) * MILLISECONDS_PER_DAY >= upper) continue;
                // Earlier days end before the window starts.
                if ((day + 2) * MILLISECONDS_PER_DAY <= Math.max(start, from))
                    break;

                const last = dayInstants(context)(day)
                    .reverse()
                    .find(
                        (instant) =>
                            instant >= Math.max(start, from) &&
                            instant < upper &&
                            (rule.until === undefined ||
                                instant <= rule.until.getTime()) &&
                            dateFromInstant(instant) !== undefined &&
                            !excluded.has(instant),
                    );
                if (last !== undefined) {
                    found[0] = Math.max(
                        found[0] ?? Number.NEGATIVE_INFINITY,
                        last,
                    );
                    break;
                }
            }

            continue;
        }

        for (const day of days) {
            // A day that ends before the start holds no occurrence.
            if ((day + 2) * MILLISECONDS_PER_DAY <= start) continue;

            if (
                // A day before the window holds timesPerDay occurrences unless a clock
                // change cuts it short, so it is counted without being read.
                day > anchorDay &&
                (day + 2) * MILLISECONDS_PER_DAY <= from &&
                (rule.count === undefined ||
                    (produced + timesPerDay <= count &&
                        clock.startOf({ day: day + 1 }) -
                            clock.startOf({ day }) ===
                            MILLISECONDS_PER_DAY))
            ) {
                produced += rule.count === undefined ? 0 : timesPerDay;
                if (produced === count) {
                    finished = true;
                    break;
                }

                continue;
            }

            finished = dayInstants(context)(day).some(take);
            if (finished || (!keepLast && found.length >= maximum)) break;
        }
    }

    return found;
}

/**
 * The greatest number of occurrences one period can hold, which tells when a
 * set position can never select anything.
 */
function mostPerPeriod({ rule }: RuleContextType): number {
    const minutes = rule.byMinute?.length ?? 1;
    const seconds = rule.bySecond?.length ?? 1;
    const timesPerDay = (rule.byHour?.length ?? 1) * minutes * seconds;
    switch (rule.frequency) {
        case "yearly":
            return 366 * timesPerDay;
        case "monthly":
            return 31 * timesPerDay;
        case "weekly":
            return (rule.byWeekday?.length ?? 1) * timesPerDay;
        case "daily":
            return timesPerDay;
        case "hourly":
            return minutes * seconds;
        case "minutely":
            return seconds;
        case "secondly":
            return 1;
    }
}

/** Sorts numbers from low to high. */
function ascending(first: number, second: number): number {
    return first - second;
}

/** Pushes an instant that is inside the window and not excluded. */
function keepInstant({
    context,
    found,
    instant,
    from,
    upper,
    keepLast,
}: {
    context: RuleContextType;
    found: number[];
    instant: number;
    from: number;
    upper: number;
    keepLast: boolean;
}): void {
    if (
        instant >= from &&
        instant < upper &&
        dateFromInstant(instant) !== undefined &&
        !context.excluded.has(instant)
    ) {
        if (!keepLast) found.push(instant);
        else {
            found[0] = Math.max(found[0] ?? Number.NEGATIVE_INFINITY, instant);
        }
    }
}

/**
 * The index of a period that may hold occurrences at or after `from`.
 * It is early, never late, because it divides by the longest period.
 */
function firstPeriodIndex({
    context,
    from,
}: {
    context: RuleContextType;
    from: number;
}): number {
    const { rule, interval, start } = context;

    return Math.max(
        0,
        Math.floor(
            (from - start) / (interval * periodMilliseconds[rule.frequency]),
        ) - 1,
    );
}

/** @returns The length of a period that steps in elapsed time, otherwise `undefined`. */
function elapsedStep(frequency: RecurrenceFrequencyType): number | undefined {
    return frequency === "hourly" ||
        frequency === "minutely" ||
        frequency === "secondly"
        ? periodMilliseconds[frequency]
        : undefined;
}

/**
 * A time before every instant of a period, so a period whose bound is at or
 * after the end of the window cannot add to it. It is `NaN` past the range
 * of day numbers, which ends the search.
 */
function periodBound({
    context,
    index,
}: {
    context: RuleContextType;
    index: number;
}): number {
    const { rule } = context;
    // One day covers any zone offset. A week-number rule can reach back
    // into the previous year.
    const reach =
        rule.frequency === "yearly" && rule.byWeekNumber !== undefined ? 8 : 1;

    return (
        (firstDayOfPeriod({ context, index }) - reach) * MILLISECONDS_PER_DAY
    );
}

/** @returns The local day, counted from 1970-01-01, that period `index` begins on. */
function firstDayOfPeriod({
    context,
    index,
}: {
    context: RuleContextType;
    index: number;
}): number {
    const { rule, interval, anchor, anchorDay } = context;
    const steps = index * interval;
    if (rule.frequency === "yearly") {
        return gregorianDayNumber({
            year: anchor.year + steps,
            month: 1,
            day: 1,
        });
    }

    if (rule.frequency === "monthly") {
        const months = anchor.year * 12 + anchor.month - 1 + steps;

        return gregorianDayNumber({
            year: Math.floor(months / 12),
            month: modulo(months, 12) + 1,
            day: 1,
        });
    }

    if (rule.frequency === "weekly") {
        return weekStartDay(context) + steps * 7;
    }

    return anchorDay + steps;
}

/** @returns The day the week of the start begins on. */
function weekStartDay(context: RuleContextType): number {
    const weekStart = context.rule.weekStart ?? 1;

    return (
        context.anchorDay -
        modulo(weekdayOfDay(context.anchorDay) - weekStart, 7)
    );
}

/** The remainder, from `0` up to the divisor, also for a negative value. */
function modulo(value: number, divisor: number): number {
    return ((value % divisor) + divisor) % divisor;
}

/**
 * The days of a period that the rule keeps, oldest first.
 *
 * The days named by `BYWEEKNO`, `BYYEARDAY`, or the months of a yearly rule
 * are the first set. `BYMONTH`, `BYMONTHDAY`, `BYDAY`, and `BYYEARDAY` then
 * keep only the days they name. A day that a month does not have is never
 * in the set, so a rule for the 31st skips the months without one.
 */
function daysOfPeriod({
    context,
    index,
}: {
    context: RuleContextType;
    index: number;
}): number[] {
    const { rule, anchor } = context;
    const first = firstDayOfPeriod({ context, index });
    let days: number[];
    if (rule.frequency === "yearly") {
        const { year } = gregorianDateFromDayNumber(first);
        if (rule.byWeekNumber !== undefined) {
            days = weekNumberDays({ context, year });
        } else if (rule.byYearDay !== undefined) {
            days = resolveSigned({
                values: rule.byYearDay,
                length: yearLength(year),
            }).map((yearDay) => first + yearDay - 1);
        } else {
            const months =
                rule.byMonth ??
                (rule.byMonthDay !== undefined || rule.byWeekday !== undefined
                    ? Array.from({ length: 12 }, (_, month) => month + 1)
                    : [anchor.month]);
            days = months.flatMap((month) => daysOfMonth({ year, month }));
        }
    } else if (rule.frequency === "monthly") {
        const { year, month } = gregorianDateFromDayNumber(first);
        days = daysOfMonth({ year, month });
    } else if (rule.frequency === "weekly") {
        days = Array.from({ length: 7 }, (_, offset) => first + offset);
    } else {
        days = [first];
    }

    return [...new Set(days)]
        .filter((dayNumber) => dayFits({ context, dayNumber }))
        .sort(ascending);
}

/**
 * Adds steps to what the call has read for a set position.
 *
 * When the call has read more than {@link maximumSetPositionSteps} steps,
 * the context is marked so the search returns `undefined`.
 */
function readSetPositionSteps({
    context,
    steps,
}: {
    context: RuleContextType;
    steps: number;
}): void {
    context.setPositionSteps += steps;
    if (context.setPositionSteps > maximumSetPositionSteps) {
        context.setPositionExceeded = true;
    }
}

/**
 * The occurrences of one local day of a rule that keeps the wall clock, oldest
 * first. A wall time a zone skips has none, and a repeated one has its earlier
 * instant.
 */
function dayInstants(context: RuleContextType): (day: number) => number[] {
    const { rule, anchor, clock } = context;
    const hours = [...(rule.byHour ?? [anchor.hour])].sort(ascending);
    const minutes = [...(rule.byMinute ?? [anchor.minute])].sort(ascending);
    const seconds = [...(rule.bySecond ?? [anchor.second])].sort(ascending);
    const startMillisecondOfDay = readMillisecondOfDay(anchor);

    return (day) => {
        const instants: number[] = [];
        for (const hour of hours) {
            for (const minute of minutes) {
                for (const second of seconds) {
                    const millisecondOfDay = readMillisecondOfDay({
                        hour,
                        minute,
                        second,
                        millisecond: anchor.millisecond,
                    });

                    // A start in the later pass of a repeated hour is itself the
                    // occurrence, at its own instant.
                    const instant =
                        day === context.anchorDay &&
                        millisecondOfDay === startMillisecondOfDay
                            ? context.start
                            : clock.wall({ day, millisecondOfDay });
                    const shown = clock.localOf({
                        epochMilliseconds: instant,
                    });
                    if (
                        dateFromInstant(instant) !== undefined &&
                        shown.day === day &&
                        shown.millisecondOfDay === millisecondOfDay
                    ) {
                        instants.push(instant);
                    }
                }
            }
        }

        // The start can fall out of order when it is in a later pass.
        return day === context.anchorDay
            ? [...new Set(instants)].sort(ascending)
            : instants;
    };
}

/**
 * The occurrences of a rule that steps in elapsed time: hourly, minutely, or
 * secondly. A repeated hour has both its instants. A rule with no parts is
 * counted in closed form. Any other is walked one local day at a time, and a
 * day before the window is counted whole, so neither a window far from the
 * start nor a large COUNT is walked step by step.
 */
function elapsedOccurrences({
    context,
    from,
    upper,
    maximum,
    keepLast,
}: {
    context: RuleContextType;
    from: number;
    upper: number;
    maximum: number;
    keepLast: boolean;
}): number[] {
    const { rule } = context;
    const hasParts =
        rule.byMonth !== undefined ||
        rule.byMonthDay !== undefined ||
        rule.byYearDay !== undefined ||
        rule.byWeekday !== undefined ||
        rule.byHour !== undefined ||
        rule.byMinute !== undefined ||
        rule.bySecond !== undefined ||
        rule.bySetPosition !== undefined;
    if (
        rule.bySetPosition?.every(
            (position) => Math.abs(position) > mostPerPeriod(context),
        ) ||
        !canReachTimeOfDay(context)
    ) {
        return [];
    }

    const window = { context, from, upper, maximum, keepLast };

    return hasParts ? walkDays(window) : pureGrid(window);
}

/**
 * Whether any step of an elapsed rule can fall on a time of day its hour,
 * minute, and second limits allow. The steps cover every time of day that
 * agrees with the start modulo the gcd of the step and a day, in each offset
 * the zone uses. When none of them is allowed the rule never matches, however
 * far the search goes.
 */
function canReachTimeOfDay(context: RuleContextType): boolean {
    const { rule, start, step } = context;
    const offsets = zoneOffsets({ timeZone: context.timeZone, start });

    const gap = greatestCommonDivisor(step as number, MILLISECONDS_PER_DAY);

    return offsets.some((offset) => {
        const residue = modulo(start + offset, MILLISECONDS_PER_DAY);

        return timeWindows(rule).some(
            ({ start: begin, length }) => modulo(residue - begin, gap) < length,
        );
    });
}

/**
 * Walks the local days that the date parts keep. A day before the window is
 * counted whole from where its steps fall, which depends only on the time of
 * day of the first step, so the count is remembered and the cost grows with
 * the days walked, not with the COUNT. Any other day is enumerated.
 */
function walkDays({
    context,
    from,
    upper,
    maximum,
    keepLast,
}: {
    context: RuleContextType;
    from: number;
    upper: number;
    maximum: number;
    keepLast: boolean;
}): number[] {
    const { rule, start, anchorDay } = context;
    const step = context.step as number;
    const unit = periodMilliseconds[rule.frequency];
    const windows = timeWindows(rule);
    const minutes = rule.frequency === "hourly" ? (rule.byMinute ?? []) : [];
    const seconds = rule.frequency === "secondly" ? [] : (rule.bySecond ?? []);
    const perStep =
        rule.frequency === "secondly"
            ? 1
            : Math.max(1, rule.frequency === "hourly" ? minutes.length : 1) *
              Math.max(1, seconds.length);
    const count = rule.count ?? Number.POSITIVE_INFINITY;
    const lastDay = Math.floor(upper / MILLISECONDS_PER_DAY) + 1;
    const passing = (firstTime: number, steps: number): number => {
        const key = `${firstTime}:${steps}`;
        let total = context.passingSteps.get(key);
        if (total === undefined) {
            const before = (time: number): number =>
                Math.min(
                    Math.max(Math.ceil((time - firstTime) / step), 0),
                    steps,
                );
            total = windows.reduce(
                (sum, { start: begin, length }) =>
                    sum + before(begin + length) - before(begin),
                0,
            );
            context.passingSteps.set(key, total);
        }

        return total;
    };
    const dayStartOf = (dayNumber: number): number => {
        let instant = context.dayStarts.get(dayNumber);
        if (instant === undefined) {
            instant = context.clock.startOf({ day: dayNumber });
            context.dayStarts.set(dayNumber, instant);
        }

        return instant;
    };
    const stepsOf = (dayNumber: number): DayStepsType => {
        let steps = context.days.get(dayNumber);
        if (steps === undefined) {
            const dayStart = dayStartOf(dayNumber);
            const dayEnd = dayStartOf(dayNumber + 1);
            const parts = constantOffsets({
                from: dayStart,
                to: dayEnd,
                clock: context.clock,
            }).map((part) => {
                const first = gridIndex({ context, instant: part.from });

                return {
                    first,
                    steps: gridIndex({ context, instant: part.to }) - first,
                    firstTime:
                        start +
                        first * step +
                        part.offset -
                        dayNumber * MILLISECONDS_PER_DAY,
                };
            });
            steps = {
                dayEnd,
                parts,
                total:
                    perStep *
                    parts.reduce(
                        (sum, part) =>
                            sum + passing(part.firstTime, part.steps),
                        0,
                    ),
            };
            context.days.set(dayNumber, steps);
        }

        return steps;
    };
    const found: number[] = [];
    let produced = 0;
    let day = nextFittingDay({
        context,
        dayNumber:
            rule.count === undefined
                ? Math.max(
                      anchorDay,
                      Math.floor(from / MILLISECONDS_PER_DAY) - 1,
                  )
                : anchorDay,
        lastDay,
    });
    while (day !== undefined && produced < count && found.length < maximum) {
        const current: number = day;
        if (dayStartOf(current) - unit >= upper) break;

        const { dayEnd, parts, total } = stepsOf(current);
        if (
            rule.bySetPosition === undefined &&
            current !== anchorDay &&
            dayEnd + unit <= from &&
            produced + total <= count
        ) {
            produced += total;
        } else {
            for (const { first, steps, firstTime } of parts) {
                const candidatesOf = (offset: number): number[] => {
                    const point = start + (first + offset) * step;
                    const time = firstTime + offset * step;
                    const minute = Math.floor(time / 60_000) % 60;
                    const second = Math.floor(time / 1_000) % 60;
                    const found = (
                        rule.frequency === "hourly" &&
                        rule.byMinute !== undefined
                            ? minutes
                            : [minute]
                    ).flatMap((candidateMinute) =>
                        (rule.frequency === "secondly" ||
                        rule.bySecond === undefined
                            ? [second]
                            : seconds
                        ).map(
                            (candidateSecond) =>
                                point +
                                (candidateMinute - minute) * 60_000 +
                                (candidateSecond - second) * 1_000,
                        ),
                    );

                    return [...new Set(found)].sort(ascending);
                };
                for (const { start: begin, length } of windows) {
                    let low = Math.max(
                        0,
                        Math.ceil((begin - firstTime) / step),
                    );
                    const high = Math.min(
                        steps,
                        Math.ceil((begin + length - firstTime) / step),
                        // Steps from here on only have occurrences at or after the end.
                        Math.ceil((upper + unit - start) / step) - first,
                    );
                    if (
                        rule.bySetPosition === undefined &&
                        current !== anchorDay
                    ) {
                        // Steps whose occurrences all come before the window are only counted.
                        const skipped = Math.min(
                            high,
                            Math.max(
                                low,
                                Math.floor((from - unit - start) / step) -
                                    first +
                                    1,
                            ),
                        );
                        produced += Math.max(0, skipped - low) * perStep;
                        low = Math.max(low, skipped);
                    }

                    if (produced >= count) return found;

                    if (
                        rule.bySetPosition === undefined &&
                        keepLast &&
                        current !== anchorDay &&
                        produced + (high - low) * perStep <= count
                    ) {
                        // Only the last occurrence is wanted, so look from the end.
                        const take = Math.min(
                            high - low,
                            Math.ceil((count - produced) / perStep),
                        );
                        for (
                            let offset = low + take - 1;
                            offset >= low;
                            offset -= 1
                        ) {
                            const before = found[0];
                            for (const candidate of candidatesOf(
                                offset,
                            ).reverse()) {
                                keepInstant({
                                    context,
                                    found,
                                    instant: candidate,
                                    from,
                                    upper,
                                    keepLast,
                                });
                            }

                            if (found[0] !== before) break;
                        }

                        produced += Math.max(0, take) * perStep;
                        continue;
                    }

                    if (rule.bySetPosition !== undefined) {
                        readSetPositionSteps({
                            context,
                            steps: Math.max(0, high - low),
                        });
                        if (context.setPositionExceeded) return found;
                    }

                    for (let offset = low; offset < high; offset += 1) {
                        let candidates = candidatesOf(offset);
                        if (rule.bySetPosition !== undefined) {
                            candidates = applySetPosition({
                                candidates,
                                positions: rule.bySetPosition,
                            });
                        }

                        for (const candidate of candidates) {
                            if (candidate < start) continue;

                            produced += 1;
                            keepInstant({
                                context,
                                found,
                                instant: candidate,
                                from,
                                upper,
                                keepLast,
                            });
                            if (produced === count) return found;
                        }

                        if (found.length >= maximum && !keepLast) return found;
                    }
                }
            }
        }

        day = nextFittingDay({ context, dayNumber: day + 1, lastDay });
    }

    return found;
}

/**
 * Splits a stretch of time into parts in which the zone offset is constant.
 */
function constantOffsets({
    from,
    to,
    clock,
}: {
    from: number;
    to: number;
    clock: DayClockType;
}): { from: number; to: number; offset: number }[] {
    const offsetAt = (instant: number): number => {
        const at = Math.min(
            Math.max(instant, -maximumEpochMilliseconds),
            maximumEpochMilliseconds,
        );
        const { day, millisecondOfDay } = clock.localOf({
            epochMilliseconds: at,
        });

        return day * MILLISECONDS_PER_DAY + millisecondOfDay - at;
    };
    const offset = offsetAt(from);
    if (
        to - from <= 1 ||
        (offset === offsetAt(to - 1) &&
            offset === offsetAt(Math.floor((from + to) / 2)))
    ) {
        return [{ from, to, offset }];
    }

    const middle = Math.floor((from + to) / 2);

    return [
        ...constantOffsets({ from, to: middle, clock }),
        ...constantOffsets({ from: middle, to, clock }),
    ];
}

/** @returns The first step at or after an instant, never before the start. */
function gridIndex({
    context,
    instant,
}: {
    context: RuleContextType;
    instant: number;
}): number {
    return Math.max(
        0,
        Math.ceil((instant - context.start) / (context.step as number)),
    );
}

/** Every step from the start is an occurrence. The window is reached by arithmetic. */
function pureGrid({
    context,
    from,
    upper,
    maximum,
    keepLast,
}: {
    context: RuleContextType;
    from: number;
    upper: number;
    maximum: number;
    keepLast: boolean;
}): number[] {
    const found: number[] = [];
    const end = Math.min(
        context.rule.count ?? Number.POSITIVE_INFINITY,
        gridIndex({ context, instant: upper }),
    );
    const first = gridIndex({ context, instant: from });
    const at = (index: number): number =>
        context.start + index * (context.step as number);
    if (keepLast) {
        // The newest point that is kept is the last one, so look from the end.
        for (
            let index = end - 1;
            index >= first && found.length === 0;
            index -= 1
        ) {
            keepInstant({
                context,
                found,
                instant: at(index),
                from,
                upper,
                keepLast,
            });
        }

        return found;
    }

    for (let index = first; index < end && found.length < maximum; index += 1) {
        keepInstant({
            context,
            found,
            instant: at(index),
            from,
            upper,
            keepLast,
        });
    }

    return found;
}

/**
 * Every offset the zone uses from the start on. The zone database has no two
 * changes less than six days apart, so a sample every five days sees every
 * offset. Offsets repeat after 2040, so a start later than that samples three
 * years.
 */
function zoneOffsets({
    timeZone,
    start,
}: {
    timeZone: string;
    start: number;
}): readonly number[] {
    const fixed = timeZone === "UTC" ? 0 : parseFixedOffsetMinutes(timeZone);
    if (fixed !== undefined) return [fixed * 60_000];

    const year = new Date(
        Math.min(
            Math.max(start, -maximumEpochMilliseconds),
            maximumEpochMilliseconds,
        ),
    ).getUTCFullYear();
    const key = `${timeZone}|${year}`;
    let offsets = sampledOffsets.get(key);
    if (offsets === undefined) {
        const first = Date.UTC(year, 0, 1);
        const found = new Set<number>();
        for (
            let instant = first;
            instant <
            Math.max(
                Date.UTC(2100, 0, 1),
                first + 3 * 366 * MILLISECONDS_PER_DAY,
            );
            instant += 5 * MILLISECONDS_PER_DAY
        ) {
            found.add(
                offsetMillisecondsAt({ epochMilliseconds: instant, timeZone }),
            );
        }

        offsets = [...found];
        if (sampledOffsets.size >= maximumZoneCacheSize) sampledOffsets.clear();
        sampledOffsets.set(key, offsets);
    }

    return offsets;
}

/** Greatest common divisor. */
function greatestCommonDivisor(first: number, second: number): number {
    return second === 0 ? first : greatestCommonDivisor(second, first % second);
}

/**
 * The stretches of the local day, in milliseconds since midnight, in which a
 * step passes the hour, minute, and second limits of the frequency.
 */
function timeWindows(
    rule: RecurrenceRuleType,
): { start: number; length: number }[] {
    const depth =
        rule.frequency === "hourly" ? 1 : rule.frequency === "minutely" ? 2 : 3;
    const lists = [
        rule.byHour,
        depth > 1 ? rule.byMinute : undefined,
        depth > 2 ? rule.bySecond : undefined,
    ];
    const last = lists.reduce<number>(
        (deepest, list, level) => (list === undefined ? deepest : level + 1),
        0,
    );
    if (last === 0) return [{ start: 0, length: MILLISECONDS_PER_DAY }];

    const units = [3_600_000, 60_000, 1_000];
    let starts = [0];
    for (let level = 0; level < last; level += 1) {
        const values = lists[level] ?? rangeOf(0, level === 0 ? 23 : 59);
        starts = starts.flatMap((base) =>
            values.map((value) => base + value * (units[level] as number)),
        );
    }

    return starts
        .sort(ascending)
        .map((start) => ({ start, length: units[last - 1] as number }));
}

/**
 * @returns The first day from `dayNumber` through `lastDay` that the date
 * limits of the rule keep, or `undefined`. It reads no zone, so a rule that
 * can never match is ruled out cheaply.
 */
function nextFittingDay({
    context,
    dayNumber,
    lastDay,
}: {
    context: RuleContextType;
    dayNumber: number;
    lastDay: number;
}): number | undefined {
    for (let day = dayNumber; day <= lastDay; day += 1) {
        if (dayFits({ context, dayNumber: day })) return day;
    }

    return undefined;
}

/**
 * The most steps a rule with a set position reads in one call before the
 * search gives up. Every step of a period is built to pick the positions, and
 * a count cannot skip a period, so the steps add up across periods and
 * windows.
 */
const maximumSetPositionSteps = 1_000_000;

/** Offsets sampled from a year on, by zone name and year. */
const sampledOffsets = /* @__PURE__ */ new Map<string, readonly number[]>();

/** The candidates at the given positions, where `-1` is the last one. */
function applySetPosition({
    candidates,
    positions,
}: {
    candidates: readonly number[];
    positions: readonly number[];
}): number[] {
    const selected = new Set<number>();
    for (const position of positions) {
        const index =
            position > 0 ? position - 1 : candidates.length + position;
        const value = candidates[index];
        if (value !== undefined) {
            selected.add(value);
        }
    }

    return [...selected].sort(ascending);
}

/**
 * The days of the weeks that `BYWEEKNO` names, in one year.
 *
 * Week 1 is the first week, starting on `weekStart`, that has at least four
 * days in the year. A negative week counts back from the last week. When
 * `BYDAY` is absent, the weekday of the start is used.
 */
function weekNumberDays({
    context,
    year,
}: {
    context: RuleContextType;
    year: number;
}): number[] {
    const { rule, anchor } = context;
    const weekStartsOn = rule.weekStart ?? 1;
    const lastWeek = weekOfDate({
        year,
        month: 12,
        day: 28,
        weekStartsOn,
        minimumDaysInFirstWeek: 4,
    }).week;

    // A day of the month or of the year names the day, so every weekday of
    // the week is a candidate; otherwise the start gives the weekday.
    const weekdays =
        rule.byWeekday?.map((item) => item.weekday) ??
        (rule.byMonthDay !== undefined || rule.byYearDay !== undefined
            ? rangeOf(1, 7)
            : [anchor.weekday]);
    const january4 = gregorianDayNumber({ year, month: 1, day: 4 });
    const weekOne = january4 - modulo(weekdayOfDay(january4) - weekStartsOn, 7);
    const days: number[] = [];
    for (const week of resolveSigned({
        values: rule.byWeekNumber as readonly number[],
        length: lastWeek,
    })) {
        for (let offset = 0; offset < 7; offset += 1) {
            const day = weekOne + (week - 1) * 7 + offset;
            if (weekdays.includes(weekdayOfDay(day) as WeekdayType)) {
                days.push(day);
            }
        }
    }

    return days;
}

/**
 * @returns The positive positions that exist, with those that do not left out.
 */
function resolveSigned({
    values,
    length,
}: {
    values: readonly number[];
    length: number;
}): number[] {
    return values
        .map((value) => (value > 0 ? value : length + value + 1))
        .filter((value) => value >= 1 && value <= length);
}

/** How many days a year has. */
function yearLength(year: number): number {
    return isGregorianLeapYear(year) ? 366 : 365;
}

/** The day numbers of a month. */
function daysOfMonth({
    year,
    month,
}: {
    year: number;
    month: number;
}): number[] {
    const first = gregorianDayNumber({ year, month, day: 1 });

    return Array.from(
        { length: daysInGregorianMonth({ year, month }) },
        (_, offset) => first + offset,
    );
}

/**
 * Whether a day passes every limit of the rule. A part the rule leaves out
 * is taken from the start: its day for a monthly or yearly rule and its
 * weekday for a weekly one.
 */
function dayFits({
    context,
    dayNumber,
}: {
    context: RuleContextType;
    dayNumber: number;
}): boolean {
    const { rule, anchor } = context;
    const { year, month, day } = gregorianDateFromDayNumber(dayNumber);
    const weekday = weekdayOfDay(dayNumber);
    const januaryFirst = gregorianDayNumber({ year, month: 1, day: 1 });
    const monthLength = daysInGregorianMonth({ year, month });
    const named =
        rule.byMonthDay !== undefined ||
        rule.byWeekday !== undefined ||
        rule.byYearDay !== undefined ||
        rule.byWeekNumber !== undefined;
    if (rule.byMonth !== undefined && !rule.byMonth.includes(month)) {
        return false;
    }

    if (
        rule.byMonthDay !== undefined &&
        !resolveSigned({
            values: rule.byMonthDay,
            length: monthLength,
        }).includes(day)
    ) {
        return false;
    }

    if (
        rule.byYearDay !== undefined &&
        !resolveSigned({
            values: rule.byYearDay,
            length: yearLength(year),
        }).includes(dayNumber - januaryFirst + 1)
    ) {
        return false;
    }

    if (
        rule.byWeekday !== undefined &&
        !rule.byWeekday.some((item) => {
            if (item.weekday !== weekday) return false;
            if (item.occurrence === undefined) return true;

            // A number counts inside the month, or inside the year when a
            // yearly rule names no month.
            const inYear =
                rule.frequency === "yearly" && rule.byMonth === undefined;
            const position = inYear ? dayNumber - januaryFirst + 1 : day;
            const length = inYear ? yearLength(year) : monthLength;

            return (
                item.occurrence === Math.floor((position - 1) / 7) + 1 ||
                item.occurrence === -(Math.floor((length - position) / 7) + 1)
            );
        })
    ) {
        return false;
    }

    if (rule.frequency === "weekly") {
        return rule.byWeekday !== undefined || weekday === anchor.weekday;
    }

    return (
        named ||
        !(rule.frequency === "yearly" || rule.frequency === "monthly") ||
        day === anchor.day
    );
}
