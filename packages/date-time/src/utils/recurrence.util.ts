import type {
    RecurrenceFrequencyType,
    RecurrenceRuleType,
    RecurrenceWeekdayType,
} from "../types/recurrence.type.js";
import type { WeekdayType } from "../types/time.type.js";
import { addDurationToInstant } from "./arithmetic.util.js";
import {
    addGregorianDays,
    daysInGregorianMonth,
    ISOWeekdayNumber,
    isGregorianLeapYear,
} from "./gregorian.util.js";
import { weekOfDate } from "./week.util.js";
import {
    instantFromWallTime,
    readDateParts,
    resolveTimeZone,
} from "./time-zone.util.js";
import { rangeError } from "./error.util.js";

const frequencies = [
    "yearly",
    "monthly",
    "weekly",
    "daily",
    "hourly",
    "minutely",
    "secondly",
] as const;
const weekdayTokens = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"] as const;
/**
 * Parses an RFC 5545 rule with DTSTART, RRULE, RDATE, and EXDATE.
 *
 * `RSCALE` and `SKIP` are not supported. Text that uses either returns
 * `undefined`. A floating start is stored without a time zone.
 *
 * @throws {@link TypeError} When `value` is not a string.
 */
export function parseRecurrenceText({
    value,
    functionName,
}: {
    value: string;
    functionName: string;
}): RecurrenceRuleType | undefined {
    if (/\b(RSCALE|SKIP)\b/i.test(value)) return undefined;

    const lines = value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    let start: Date | undefined;
    let timeZone: string | undefined;
    let frequency: RecurrenceFrequencyType | undefined;
    const rule: Partial<RecurrenceRuleType> = {};
    const additional: Date[] = [];
    const excluded: Date[] = [];
    for (const line of lines) {
        if (/^DTSTART/i.test(line)) {
            const parsed = parseStart({ line, functionName });
            if (parsed === undefined) return undefined;

            start = parsed.start;
            timeZone = parsed.timeZone;
            continue;
        }

        if (/^RRULE:/i.test(line)) {
            const parts = line.slice(line.indexOf(":") + 1).split(";");
            for (const part of parts) {
                const [name, raw] = part.split("=");
                if (
                    name === undefined ||
                    raw === undefined ||
                    !applyPart({ functionName: functionName, rule, name, raw })
                ) {
                    return undefined;
                }
            }
            frequency = rule.frequency;
            continue;
        }

        if (/^RDATE/i.test(line)) {
            const dates = parseDateList({ functionName, line, timeZone });
            if (dates === undefined) return undefined;

            additional.push(...dates);
            continue;
        }

        if (/^EXDATE/i.test(line)) {
            const dates = parseDateList({ functionName, line, timeZone });
            if (dates === undefined) return undefined;

            excluded.push(...dates);
            continue;
        }

        return undefined;
    }

    if (start === undefined || frequency === undefined) return undefined;
    if (rule.count !== undefined && rule.until !== undefined) return undefined;
    if (
        rule.byWeekday?.some((weekday) => weekday.occurrence !== undefined) ===
            true &&
        frequency !== "monthly" &&
        frequency !== "yearly"
    ) {
        return undefined;
    }

    return {
        start,
        ...(timeZone !== undefined ? { timeZone } : {}),
        frequency,
        ...(rule.interval !== undefined ? { interval: rule.interval } : {}),
        ...(rule.count !== undefined ? { count: rule.count } : {}),
        ...(rule.until !== undefined ? { until: rule.until } : {}),
        ...(rule.weekStart !== undefined ? { weekStart: rule.weekStart } : {}),
        ...(rule.byMonth !== undefined ? { byMonth: rule.byMonth } : {}),
        ...(rule.byWeekNumber !== undefined
            ? { byWeekNumber: rule.byWeekNumber }
            : {}),
        ...(rule.byYearDay !== undefined ? { byYearDay: rule.byYearDay } : {}),
        ...(rule.byMonthDay !== undefined
            ? { byMonthDay: rule.byMonthDay }
            : {}),
        ...(rule.byWeekday !== undefined ? { byWeekday: rule.byWeekday } : {}),
        ...(rule.byHour !== undefined ? { byHour: rule.byHour } : {}),
        ...(rule.byMinute !== undefined ? { byMinute: rule.byMinute } : {}),
        ...(rule.bySecond !== undefined ? { bySecond: rule.bySecond } : {}),
        ...(rule.bySetPosition !== undefined
            ? { bySetPosition: rule.bySetPosition }
            : {}),
        ...(additional.length > 0 ? { additionalDates: additional } : {}),
        ...(excluded.length > 0 ? { excludedDates: excluded } : {}),
    };
}
import { readValidatedParts } from "./validated-parts.util.js";

/** Writes a rule as RFC 5545 text. */
export function formatRecurrenceText(rule: RecurrenceRuleType): string {
    const zone = rule.timeZone;
    const lines = [formatStart({ date: rule.start, timeZone: zone })];
    const parts = [`FREQ=${rule.frequency.toUpperCase()}`];
    if ((rule.interval ?? 1) !== 1) {
        parts.push(`INTERVAL=${rule.interval}`);
    }

    if (rule.count !== undefined) {
        parts.push(`COUNT=${rule.count}`);
    }

    if (rule.until !== undefined) {
        parts.push(
            `UNTIL=${formatStamp({ date: rule.until, timeZone: "UTC" })}`,
        );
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
    if (rule.additionalDates !== undefined && rule.additionalDates.length > 0) {
        lines.push(
            `RDATE:${rule.additionalDates.map((date) => formatStamp({ date, timeZone: zone ?? "UTC" })).join(",")}`,
        );
    }

    if (rule.excludedDates !== undefined && rule.excludedDates.length > 0) {
        lines.push(
            `EXDATE:${rule.excludedDates.map((date) => formatStamp({ date, timeZone: zone ?? "UTC" })).join(",")}`,
        );
    }

    return lines.join("\n");
}

/**
 * Occurrences inside a half-open interval.
 *
 * @param start - The inclusive start.
 * @param end - The exclusive end.
 * @param limit - The most occurrences that may be returned.
 * @returns The occurrences, oldest first.
 * @throws {@link RangeError} When more than `limit` occurrences fall in the interval.
 */
export function occurrencesBetween({
    rule,
    start,
    end,
    limit,
    functionName,
}: {
    functionName: string;
    rule: RecurrenceRuleType;
    start: number;
    end: number;
    limit: number;
}): Date[] {
    const generated = generateOccurrences({
        functionName: functionName,
        rule,
        untilEpoch: end,
        maximum: rule.count !== undefined ? rule.count + 1 : 20_000,
    });
    const inside = generated.filter(
        (date) => date.getTime() >= start && date.getTime() < end,
    );
    if (inside.length > limit) {
        throw rangeError({
            functionName,
            argumentName: "limit",
            requirement: `at most ${limit} occurrences`,
            value: limit,
        });
    }

    return inside;
}

/**
 * The next or previous occurrence.
 *
 * @param direction - `1` looks forward and `-1` looks backward.
 * @returns The occurrence, or `undefined` when the rule has none in that direction.
 */
export function adjacentOccurrence({
    rule,
    now,
    direction,
    includeNow,
    functionName,
}: {
    functionName: string;
    rule: RecurrenceRuleType;
    now: number;
    direction: 1 | -1;
    includeNow: boolean;
}): Date | undefined {
    const horizon = addDurationToInstant({
        functionName: functionName,
        epochMilliseconds: now,
        duration: { years: direction * 20 },
        timeZone: rule.timeZone ?? "UTC",
        disambiguation: "compatible",
        overflow: "constrain",
    });
    const start = direction > 0 ? now : horizon;
    const end = direction > 0 ? horizon : now + (includeNow ? 1 : 0);
    // The first later occurrence is enough. Periods after it sort later.
    const stopAtInstant =
        direction > 0 ? now + (includeNow ? 0 : 1) : undefined;
    const found = generateOccurrences({
        functionName: functionName,
        rule,
        untilEpoch: Math.max(start, end),
        maximum: rule.count ?? 10_000,
        stopAtInstant,
    }).filter((date) => {
        const time = date.getTime();
        if (direction > 0) {
            return includeNow
                ? time >= now && time < end
                : time > now && time < end;
        }

        return includeNow
            ? time <= now && time >= start
            : time < now && time >= start;
    });
    return direction > 0 ? found[0] : found[found.length - 1];
}

/** @param line - A `DTSTART` line. */
function parseStart({
    line,
    functionName,
}: {
    line: string;
    functionName: string;
}): { start: Date; timeZone?: string } | undefined {
    const match = /^DTSTART(?:;TZID=([^:]+))?:(\d{8}(?:T\d{6}Z?)?)$/i.exec(
        line.trim(),
    );
    if (match === null) return undefined;

    const zone = match[1];
    const stamp = parseStamp({
        functionName: functionName,
        stamp: match[2] as string,
        timeZone: zone ?? "UTC",
    });
    if (stamp === undefined) return undefined;

    return zone === undefined
        ? { start: stamp }
        : {
              start: stamp,
              timeZone: resolveTimeZone({ functionName, timeZone: zone }),
          };
}

/** @returns `false` when the part is not valid. */
function applyPart({
    rule,
    name,
    raw,
    functionName,
}: {
    functionName: string;
    rule: Partial<RecurrenceRuleType>;
    name: string;
    raw: string;
}): boolean {
    const key = name.toUpperCase();
    if (key === "FREQ") {
        const frequency = raw.toLowerCase();
        if (!(frequencies as readonly string[]).includes(frequency)) {
            return false;
        }
        rule.frequency = frequency as RecurrenceFrequencyType;

        return true;
    }

    if (key === "INTERVAL") {
        const interval = Number(raw);
        if (!Number.isInteger(interval) || interval < 1) return false;

        rule.interval = interval;
        return true;
    }

    if (key === "COUNT") {
        const count = Number(raw);
        if (!Number.isInteger(count) || count < 1) return false;

        rule.count = count;
        return true;
    }

    if (key === "UNTIL") {
        const until = parseStamp({
            functionName: functionName,
            stamp: raw,
            timeZone: "UTC",
        });
        if (until === undefined) return false;

        rule.until = until;
        return true;
    }

    if (key === "WKST") {
        const weekday = weekdayToken(raw);
        if (weekday === undefined) return false;

        rule.weekStart = weekday;
        return true;
    }

    if (key === "BYDAY") {
        const weekdays = raw.split(",").map(parseWeekdayToken);
        if (weekdays.some((weekday) => weekday === undefined)) return false;

        rule.byWeekday = weekdays as RecurrenceWeekdayType[];
        return true;
    }

    const numbers = raw.split(",").map(Number);
    if (numbers.some((value) => !Number.isInteger(value))) return false;
    if (key === "BYMONTH") {
        if (!numbers.every((value) => value >= 1 && value <= 12)) return false;
        rule.byMonth = numbers;
    } else if (key === "BYWEEKNO") {
        if (!ordinalsInRange({ numbers, limit: 53 })) return false;
        rule.byWeekNumber = numbers;
    } else if (key === "BYYEARDAY") {
        if (!ordinalsInRange({ numbers, limit: 366 })) return false;
        rule.byYearDay = numbers;
    } else if (key === "BYMONTHDAY") {
        if (!ordinalsInRange({ numbers, limit: 31 })) return false;
        rule.byMonthDay = numbers;
    } else if (key === "BYHOUR") {
        if (!numbers.every((value) => value >= 0 && value <= 23)) return false;
        rule.byHour = numbers;
    } else if (key === "BYMINUTE") {
        if (!numbers.every((value) => value >= 0 && value <= 59)) return false;
        rule.byMinute = numbers;
    } else if (key === "BYSECOND") {
        if (!numbers.every((value) => value >= 0 && value <= 59)) return false;
        rule.bySecond = numbers;
    } else if (key === "BYSETPOS") {
        if (!ordinalsInRange({ numbers, limit: 366 })) return false;
        rule.bySetPosition = numbers;
    } else {
        return false;
    }

    return true;
}

/**
 * @param line - An `RDATE` or `EXDATE` line.
 * @param timeZone - The rule zone used when a stamp has none.
 */
function parseDateList({
    functionName,
    line,
    timeZone,
}: {
    functionName: string;
    line: string;
    timeZone: string | undefined;
}): Date[] | undefined {
    const text = line.slice(line.indexOf(":") + 1);
    const dates: Date[] = [];
    for (const stamp of text.split(",")) {
        const parsed = parseStamp({
            functionName: functionName,
            stamp: stamp.trim(),
            timeZone: timeZone ?? "UTC",
        });
        if (parsed === undefined) return undefined;

        dates.push(parsed);
    }

    return dates;
}

function formatStart({
    date,
    timeZone,
}: {
    date: Date;
    timeZone: string | undefined;
}): string {
    if (timeZone === undefined) {
        return `DTSTART:${formatStamp({ date, timeZone: "UTC" })}`;
    }

    return `DTSTART;TZID=${timeZone}:${formatStamp({ date, timeZone })}`;
}

/** @param timeZone - The zone, or UTC for a `Z` stamp. */
function formatStamp({
    date,
    timeZone,
}: {
    date: Date;
    timeZone: string;
}): string {
    const parts = readDateParts({
        epochMilliseconds: date.getTime(),
        timeZone,
    });
    const stamp = `${pad({ value: parts.year, width: 4 })}${pad({ value: parts.month, width: 2 })}${pad({ value: parts.day, width: 2 })}T${pad({ value: parts.hour, width: 2 })}${pad({ value: parts.minute, width: 2 })}${pad({ value: parts.second, width: 2 })}`;

    return timeZone === "UTC" ? `${stamp}Z` : stamp;
}

/** @param values - The values, when the rule has them. */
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

function formatWeekday(weekday: RecurrenceWeekdayType): string {
    const token = weekdayTokens[weekday.weekday - 1] as string;
    return weekday.occurrence === undefined
        ? token
        : `${weekday.occurrence}${token}`;
}

/** @returns Occurrences from the start through `until`, oldest first. */
function generateOccurrences({
    rule,
    untilEpoch,
    maximum,
    stopAtInstant,
    functionName,
}: {
    functionName: string;
    rule: RecurrenceRuleType;
    untilEpoch: number;
    maximum: number;
    stopAtInstant?: number | undefined;
}): Date[] {
    const timeZone = rule.timeZone ?? "UTC";
    const interval = rule.interval ?? 1;
    const occurrences: number[] = [];
    const excluded = new Set(
        (rule.excludedDates ?? []).map((date) => date.getTime()),
    );
    let recordedStopInstant = false;
    for (
        let index = 0;
        index < 20_000 && occurrences.length < maximum && !recordedStopInstant;
        index += 1
    ) {
        const period = movePeriod({
            functionName: functionName,
            epochMilliseconds: rule.start.getTime(),
            frequency: rule.frequency,
            steps: interval * index,
            timeZone,
        });
        const bound =
            rule.until === undefined
                ? untilEpoch
                : Math.min(untilEpoch, rule.until.getTime());
        if (
            index > 0 &&
            periodStartsAfterBound({
                functionName: functionName,
                period,
                bound,
                rule,
                timeZone,
            })
        ) {
            break;
        }

        let candidates = expandPeriod({
            functionName: functionName,
            periodStart: period,
            rule,
            timeZone,
        });
        if (rule.bySetPosition !== undefined && rule.bySetPosition.length > 0) {
            candidates = applySetPosition({
                candidates,
                positions: rule.bySetPosition,
            });
        }
        candidates = candidates.filter((instant) => {
            if (instant < rule.start.getTime() || excluded.has(instant)) {
                return false;
            }

            return rule.until === undefined || instant <= rule.until.getTime();
        });

        for (const candidate of candidates) {
            occurrences.push(candidate);
            if (stopAtInstant !== undefined && candidate >= stopAtInstant) {
                recordedStopInstant = true;
                break;
            }

            if (rule.count !== undefined && occurrences.length >= rule.count) {
                break;
            }
        }

        if (rule.count !== undefined && occurrences.length >= rule.count) {
            break;
        }
    }

    for (const extra of rule.additionalDates ?? []) {
        if (!excluded.has(extra.getTime())) {
            occurrences.push(extra.getTime());
        }
    }

    return [...new Set(occurrences)]
        .sort((first, second) => first - second)
        .slice(0, rule.count ?? occurrences.length)
        .map((instant) => new Date(instant));
}

/** @param stamp - `YYYYMMDD` or `YYYYMMDDTHHMMSS` with an optional `Z`. */
function parseStamp({
    stamp,
    timeZone,
    functionName,
}: {
    functionName: string;
    stamp: string;
    timeZone: string;
}): Date | undefined {
    const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(
        stamp,
    );
    if (match === null) return undefined;

    const parts = readValidatedParts({
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3]),
        hour: Number(match[4] ?? "0"),
        minute: Number(match[5] ?? "0"),
        second: Number(match[6] ?? "0"),
    });
    if (parts === undefined) return undefined;

    const zone = match[7] === "Z" ? "UTC" : timeZone;
    try {
        return new Date(
            instantFromWallTime({
                functionName: functionName,
                parts,
                timeZone: zone,
                disambiguation: "compatible",
            }),
        );
    } catch {
        return undefined;
    }
}

/**
 * @param token - `MO` or `2MO` or `-1FR`.
 * @returns The weekday, or `undefined`.
 */
function parseWeekdayToken(token: string): RecurrenceWeekdayType | undefined {
    const match = /^([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)$/i.exec(token);
    if (match === null) return undefined;

    const weekday = weekdayToken(match[2] as string) as WeekdayType;

    if (match[1] === undefined) return { weekday };

    const occurrence = Number(match[1]);
    if (occurrence === 0 || Math.abs(occurrence) > 53) return undefined;

    return { weekday, occurrence };
}

/** @returns The ISO weekday, or `undefined`. */
function weekdayToken(token: string): WeekdayType | undefined {
    const index = weekdayTokens.indexOf(
        token.toUpperCase() as (typeof weekdayTokens)[number],
    );

    return index < 0 ? undefined : ((index + 1) as WeekdayType);
}

/**
 * @param width - How many digits to write.
 * @returns The padded text.
 */
function pad({ value, width }: { value: number; width: number }): string {
    return String(value).padStart(width, "0");
}

/**
 * @param numbers - Ordinals. Zero is never valid.
 * @param limit - The largest absolute value.
 */
function ordinalsInRange({
    numbers,
    limit,
}: {
    numbers: readonly number[];
    limit: number;
}): boolean {
    return numbers.every(
        (value) => value !== 0 && value >= -limit && value <= limit,
    );
}

/**
 * Whether this period's calendar unit begins after `bound`.
 *
 * A monthly or weekly period can name a day earlier than its anchor, so
 * the anchor itself being past `bound` is not enough to stop.
 */
function periodStartsAfterBound({
    period,
    bound,
    rule,
    timeZone,
    functionName,
}: {
    functionName: string;
    period: number;
    bound: number;
    rule: RecurrenceRuleType;
    timeZone: string;
}): boolean {
    if (
        rule.frequency === "hourly" ||
        rule.frequency === "minutely" ||
        rule.frequency === "secondly"
    ) {
        return period > bound;
    }

    const parts = readDateParts({ epochMilliseconds: period, timeZone });
    const date =
        rule.frequency === "yearly"
            ? { year: parts.year, month: 1, day: 1 }
            : rule.frequency === "monthly"
              ? { year: parts.year, month: parts.month, day: 1 }
              : rule.frequency === "weekly"
                ? startOfWeekContaining({
                      year: parts.year,
                      month: parts.month,
                      day: parts.day,
                      weekStartsOn: rule.weekStart ?? 1,
                  })
                : { year: parts.year, month: parts.month, day: parts.day };
    const start = instantFromWallTime({
        functionName,
        parts: { ...date, hour: 0, minute: 0, second: 0, millisecond: 0 },
        timeZone,
        disambiguation: "compatible",
    });

    return start > bound;
}

/**
 * @param expands - Whether the list adds times. A finer frequency only
 * keeps the current value when it is in the list.
 */
function listedOrCurrent({
    listed,
    current,
    expands,
}: {
    listed: readonly number[] | undefined;
    current: number;
    expands: boolean;
}): number[] {
    if (listed === undefined) return [current];
    if (expands) return [...listed];

    return listed.includes(current) ? [current] : [];
}

/** @param steps - How many intervals to move. Zero stays put. */
function movePeriod({
    epochMilliseconds,
    frequency,
    steps,
    timeZone,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    frequency: RecurrenceFrequencyType;
    steps: number;
    timeZone: string;
}): number {
    if (steps === 0) return epochMilliseconds;

    const duration =
        frequency === "yearly"
            ? { years: steps }
            : frequency === "monthly"
              ? { months: steps }
              : frequency === "weekly"
                ? { weeks: steps }
                : frequency === "daily"
                  ? { days: steps }
                  : frequency === "hourly"
                    ? { hours: steps }
                    : frequency === "minutely"
                      ? { minutes: steps }
                      : { seconds: steps };
    return addDurationToInstant({
        functionName: functionName,
        epochMilliseconds,
        duration,
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
}

/** @returns Candidate instants in that period, oldest first. */
function expandPeriod({
    periodStart,
    rule,
    timeZone,
    functionName,
}: {
    functionName: string;
    periodStart: number;
    rule: RecurrenceRuleType;
    timeZone: string;
}): number[] {
    const parts = readDateParts({ epochMilliseconds: periodStart, timeZone });
    const expandsHour =
        rule.frequency === "yearly" ||
        rule.frequency === "monthly" ||
        rule.frequency === "weekly" ||
        rule.frequency === "daily";
    const hours = listedOrCurrent({
        listed: rule.byHour,
        current: parts.hour,
        expands: expandsHour,
    });
    const minutes = listedOrCurrent({
        listed: rule.byMinute,
        current: parts.minute,
        expands: expandsHour || rule.frequency === "hourly",
    });
    const seconds = listedOrCurrent({
        listed: rule.bySecond,
        current: parts.second,
        expands: rule.frequency !== "secondly",
    });
    const days = daysInPeriod({ parts, rule });
    const timesOfDay = hours.flatMap((hour) =>
        minutes.flatMap((minute) =>
            seconds.map((second) => ({ hour, minute, second })),
        ),
    );
    const instants: number[] = [];

    for (const day of days) {
        if (!isDayAllowed({ day, rule })) continue;

        for (const time of timesOfDay) {
            const instant = readWallTimeInstant({
                functionName: functionName,
                day,
                time,
                timeZone,
            });
            if (instant !== undefined) instants.push(instant);
        }
    }

    return [...new Set(instants)].sort((first, second) => first - second);
}

/**
 * @param positions - 1-based positions. Negative positions count from the end.
 */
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

    return [...selected].sort((first, second) => first - second);
}

function daysInPeriod({
    parts,
    rule,
}: {
    parts: { year: number; month: number; day: number; weekday: WeekdayType };
    rule: RecurrenceRuleType;
}): { year: number; month: number; day: number }[] {
    if (rule.frequency === "yearly" && rule.byWeekNumber !== undefined) {
        return daysInWeekNumbers({ parts, rule });
    }

    // YEARLY + BYYEARDAY must expand the named days of the year. Using the
    // start month, then filtering, would drop every day outside that month.
    if (rule.frequency === "yearly" && rule.byYearDay !== undefined) {
        return daysInYearDays({ year: parts.year, yearDays: rule.byYearDay });
    }

    if (rule.frequency === "yearly") {
        const months = rule.byMonth ?? [parts.month];
        const days: { year: number; month: number; day: number }[] = [];
        for (const month of months) {
            days.push(
                ...daysInMonth({
                    year: parts.year,
                    month,
                    fallbackDay: parts.day,
                    rule,
                }),
            );
        }

        return days;
    }

    if (rule.frequency === "monthly") {
        return daysInMonth({
            year: parts.year,
            month: parts.month,
            fallbackDay: parts.day,
            rule,
        });
    }

    if (rule.frequency === "weekly") return daysInWeek({ parts, rule });

    const day = { year: parts.year, month: parts.month, day: parts.day };
    if (!dayMatchesLimits({ day, rule })) return [];

    return [day];
}

/** Applies the month, year-day, and month-length filters of `rule`. */
function isDayAllowed({
    day,
    rule,
}: {
    day: { year: number; month: number; day: number };
    rule: RecurrenceRuleType;
}): boolean {
    if (rule.byMonth !== undefined && !rule.byMonth.includes(day.month)) {
        return false;
    }

    if (rule.byYearDay !== undefined) {
        const ordinal = dayOfYear({
            year: day.year,
            month: day.month,
            day: day.day,
        });
        const yearLength = isGregorianLeapYear(day.year) ? 366 : 365;
        const matches = rule.byYearDay.some(
            (yearDay) => resolveYearDay({ yearDay, yearLength }) === ordinal,
        );
        if (!matches) {
            return false;
        }
    }

    return (
        day.day <= daysInGregorianMonth({ year: day.year, month: day.month })
    );
}

/**
 * Converts a wall time to an instant.
 *
 * @returns `undefined` when the wall time is skipped by a zone transition or
 * does not read back as the same day and hour.
 */
function readWallTimeInstant({
    day,
    time,
    timeZone,
    functionName,
}: {
    functionName: string;
    day: { year: number; month: number; day: number };
    time: { hour: number; minute: number; second: number };
    timeZone: string;
}): number | undefined {
    try {
        const instant = instantFromWallTime({
            functionName: functionName,
            parts: { ...day, ...time, millisecond: 0 },
            timeZone,
            disambiguation: "compatible",
        });
        const resolved = readDateParts({
            epochMilliseconds: instant,
            timeZone,
        });

        if (resolved.day === day.day && resolved.hour === time.hour) {
            return instant;
        }
    } catch {
        return undefined;
    }

    return undefined;
}

/**
 * Days of the requested week numbers in a year.
 *
 * Week 1 is the first week, starting on `weekStart`, that has at least four
 * days in the year. A negative week counts back from the last week. When
 * `BYDAY` is absent, the weekday of the start is used.
 */
function daysInWeekNumbers({
    parts,
    rule,
}: {
    parts: { year: number; month: number; day: number; weekday: WeekdayType };
    rule: RecurrenceRuleType;
}): { year: number; month: number; day: number }[] {
    const weekStartsOn = rule.weekStart ?? 1;
    const lastWeek = weekOfDate({
        year: parts.year,
        month: 12,
        day: 28,
        weekStartsOn,
        minimumDaysInFirstWeek: 4,
    }).week;
    const weekNumbers = (rule.byWeekNumber as readonly number[])
        .map((weekNumber) =>
            weekNumber > 0 ? weekNumber : lastWeek + weekNumber + 1,
        )
        .filter((weekNumber) => weekNumber >= 1 && weekNumber <= lastWeek);
    const weekdays = rule.byWeekday?.map((weekday) => weekday.weekday) ?? [
        parts.weekday,
    ];
    const weekOne = startOfWeekContaining({
        year: parts.year,
        month: 1,
        day: 4,
        weekStartsOn,
    });
    const days: { year: number; month: number; day: number }[] = [];
    for (const weekNumber of weekNumbers) {
        const weekStart = addGregorianDays({
            year: weekOne.year,
            month: weekOne.month,
            day: weekOne.day,
            dayCount: (weekNumber - 1) * 7,
        });
        for (let offset = 0; offset < 7; offset += 1) {
            const date = addGregorianDays({
                year: weekStart.year,
                month: weekStart.month,
                day: weekStart.day,
                dayCount: offset,
            });
            const weekday = ISOWeekdayNumber({
                year: date.year,
                month: date.month,
                day: date.day,
            });
            if (weekdays.includes(weekday)) {
                days.push(date);
            }
        }
    }

    return days;
}

/**
 * Days named by `BYYEARDAY` in one Gregorian year.
 *
 * A negative value counts from the end of the year, so `-1` is 31 December.
 * A day that does not exist in that year, such as 366 in a common year, is
 * omitted.
 */
function daysInYearDays({
    year,
    yearDays,
}: {
    year: number;
    yearDays: readonly number[];
}): { year: number; month: number; day: number }[] {
    const yearLength = isGregorianLeapYear(year) ? 366 : 365;
    const days: { year: number; month: number; day: number }[] = [];
    for (const yearDay of yearDays) {
        const resolved = resolveYearDay({ yearDay, yearLength });
        if (resolved === undefined) continue;

        days.push(
            addGregorianDays({
                year,
                month: 1,
                day: 1,
                dayCount: resolved - 1,
            }),
        );
    }

    return days;
}

/** Whether a civil day is in the rule's month-day and weekday limits. */
function dayMatchesLimits({
    day,
    rule,
}: {
    day: { year: number; month: number; day: number };
    rule: RecurrenceRuleType;
}): boolean {
    if (rule.byMonthDay !== undefined) {
        const allowed = resolvedMonthDays({
            year: day.year,
            month: day.month,
            monthDays: rule.byMonthDay,
        });
        if (!allowed.includes(day.day)) return false;
    }

    if (rule.byWeekday === undefined) return true;

    const weekday = ISOWeekdayNumber(day);
    return rule.byWeekday.some((item) => {
        if (item.weekday !== weekday) return false;
        if (item.occurrence === undefined) return true;

        return weekdayDaysInMonth({
            year: day.year,
            month: day.month,
            weekday: item,
        }).includes(day.day);
    });
}

/** @param monthDays - Positive days and negative days counted from the end. */
function resolvedMonthDays({
    year,
    month,
    monthDays,
}: {
    year: number;
    month: number;
    monthDays: readonly number[];
}): number[] {
    const length = daysInGregorianMonth({ year, month });
    const resolved: number[] = [];
    for (const day of monthDays) {
        const value = day > 0 ? day : length + day + 1;
        if (value >= 1 && value <= length) resolved.push(value);
    }

    return resolved;
}

/** @param fallbackDay - The day used when the rule does not name one. */
function daysInMonth({
    year,
    month,
    fallbackDay,
    rule,
}: {
    year: number;
    month: number;
    fallbackDay: number;
    rule: RecurrenceRuleType;
}): { year: number; month: number; day: number }[] {
    const monthDays =
        rule.byMonthDay === undefined
            ? undefined
            : resolvedMonthDays({
                  year,
                  month,
                  monthDays: rule.byMonthDay,
              });
    const weekdays =
        rule.byWeekday === undefined
            ? undefined
            : rule.byWeekday.flatMap((weekday) =>
                  weekdayDaysInMonth({ year, month, weekday }),
              );
    let days: number[];
    if (monthDays !== undefined && weekdays !== undefined) {
        const allowed = new Set(weekdays);
        days = monthDays.filter((day) => allowed.has(day));
    } else if (monthDays !== undefined) {
        days = monthDays;
    } else if (weekdays !== undefined) {
        days = weekdays;
    } else {
        days = [fallbackDay];
    }

    return [...new Set(days)]
        .sort((first, second) => first - second)
        .map((day) => ({ year, month, day }));
}

function daysInWeek({
    parts,
    rule,
}: {
    parts: { year: number; month: number; day: number; weekday: WeekdayType };
    rule: RecurrenceRuleType;
}): { year: number; month: number; day: number }[] {
    const weekStartsOn = rule.weekStart ?? 1;
    const weekdays = rule.byWeekday ?? [{ weekday: parts.weekday }];
    const weekStart = startOfWeekContaining({
        year: parts.year,
        month: parts.month,
        day: parts.day,
        weekStartsOn,
    });

    return weekdays
        .map((weekday) => {
            const dayOffset = (weekday.weekday - weekStartsOn + 7) % 7;

            return addGregorianDays({
                year: weekStart.year,
                month: weekStart.month,
                day: weekStart.day,
                dayCount: dayOffset,
            });
        })
        .filter((day) => dayMatchesLimits({ day, rule }));
}

function dayOfYear({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): number {
    let count = day;
    for (let cursor = 1; cursor < month; cursor += 1) {
        count += daysInGregorianMonth({ year, month: cursor });
    }

    return count;
}

/**
 * @returns The positive day of the year, or `undefined` when it does not
 * exist in a year of `yearLength` days.
 */
function resolveYearDay({
    yearDay,
    yearLength,
}: {
    yearDay: number;
    yearLength: number;
}): number | undefined {
    const resolved = yearDay > 0 ? yearDay : yearLength + yearDay + 1;
    if (resolved < 1 || resolved > yearLength) return undefined;

    return resolved;
}

/** @param weekStartsOn - ISO weekday that starts the week. */
function startOfWeekContaining({
    year,
    month,
    day,
    weekStartsOn,
}: {
    year: number;
    month: number;
    day: number;
    weekStartsOn: WeekdayType;
}): { year: number; month: number; day: number } {
    const weekday = ISOWeekdayNumber({ year, month, day });
    const daysBack = (weekday - weekStartsOn + 7) % 7;
    return addGregorianDays({ year, month, day, dayCount: -daysBack });
}

function weekdayDaysInMonth({
    year,
    month,
    weekday,
}: {
    year: number;
    month: number;
    weekday: RecurrenceWeekdayType;
}): number[] {
    const length = daysInGregorianMonth({ year, month });
    const matches: number[] = [];
    for (let day = 1; day <= length; day += 1) {
        if (ISOWeekdayNumber({ year, month, day }) === weekday.weekday) {
            matches.push(day);
        }
    }

    if (weekday.occurrence === undefined) return matches;
    if (weekday.occurrence > 0) {
        const day = matches[weekday.occurrence - 1];
        return day === undefined ? [] : [day];
    }

    const day = matches[matches.length + weekday.occurrence];
    return day === undefined ? [] : [day];
}
