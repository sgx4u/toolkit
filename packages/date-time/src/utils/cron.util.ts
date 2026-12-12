import type { CronScheduleType } from "../types/cron.type.js";
import type { DatePartsType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import {
    addDurationToInstant,
    adjacentDayStart,
    startOfInstant,
} from "./arithmetic.util.js";
import {
    daysInGregorianMonth,
    type GregorianPartsType,
} from "./gregorian.util.js";
import { instantFromWallTime, readDateParts } from "./time-zone.util.js";

const monthNames = [
    "jan",
    "feb",
    "mar",
    "apr",
    "may",
    "jun",
    "jul",
    "aug",
    "sep",
    "oct",
    "nov",
    "dec",
];
const weekdayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const weekdayLabels = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];

const nicknames: Readonly<Record<string, string>> = {
    "@yearly": "0 0 0 1 1 *",
    "@annually": "0 0 0 1 1 *",
    "@monthly": "0 0 0 1 * *",
    "@weekly": "0 0 0 * * 0",
    "@daily": "0 0 0 * * *",
    "@midnight": "0 0 0 * * *",
    "@hourly": "0 0 * * * *",
};

/** A parsed day field, including cron's last-day and nth-weekday marks. */
type ParsedDayFieldType = {
    values: readonly number[] | "any";
    last: boolean;
    lastOffset?: number;
    nearestWeekday?: number;
    lastWeekday: boolean;
    nth: { dayOfWeek: number; occurrence: number }[];
    lastOfWeekday: number[];
};

/**
 * Parses a cron expression.
 *
 * @param seconds - Whether a seconds field is optional, required, or forbidden.
 * @returns The schedule, or `undefined` when the text is not a cron expression.
 * @throws {@link TypeError} When `expression` is not a string.
 * @throws {@link RangeError} When `seconds` is not a known mode.
 */
export function parseCronText({
    expression,
    seconds = "optional",
}: {
    expression: string;
    seconds?: "optional" | "required" | "none" | undefined;
}): CronScheduleType | undefined {
    const trimmed = expression.trim().replace(/\s+/g, " ");
    if (trimmed.toLowerCase() === "@reboot") return undefined;

    const expanded = nicknames[trimmed.toLowerCase()] ?? trimmed;
    const fieldTexts = splitCronFields({ expanded, seconds });
    if (fieldTexts === undefined) return undefined;

    const {
        secondText,
        minuteText,
        hourText,
        dayOfMonthText,
        monthText,
        dayOfWeekText,
    } = fieldTexts;

    const secondValues = parseNumberField({
        text: secondText,
        minimum: 0,
        maximum: 59,
    });
    const minutes = parseNumberField({
        text: minuteText,
        minimum: 0,
        maximum: 59,
    });
    const hours = parseNumberField({
        text: hourText,
        minimum: 0,
        maximum: 23,
    });
    const months = parseNumberField({
        text: monthText,
        minimum: 1,
        maximum: 12,
        names: monthNames,
    });
    const dayOfMonth = parseDayField({ text: dayOfMonthText, kind: "month" });
    const dayOfWeek = parseDayField({ text: dayOfWeekText, kind: "week" });
    if (
        secondValues === undefined ||
        minutes === undefined ||
        hours === undefined ||
        months === undefined ||
        dayOfMonth === undefined ||
        dayOfWeek === undefined
    ) {
        return undefined;
    }

    return {
        expression: trimmed,
        seconds:
            secondValues === "any"
                ? range({ minimum: 0, maximum: 59 })
                : secondValues,
        minutes:
            minutes === "any" ? range({ minimum: 0, maximum: 59 }) : minutes,
        hours: hours === "any" ? range({ minimum: 0, maximum: 23 }) : hours,
        daysOfMonth: dayOfMonth.values,
        months: months === "any" ? range({ minimum: 1, maximum: 12 }) : months,
        daysOfWeek: dayOfWeek.values,
        lastDayOfMonth: dayOfMonth.last,
        ...(dayOfMonth.lastOffset !== undefined
            ? { lastDayOfMonthOffset: dayOfMonth.lastOffset }
            : {}),
        ...(dayOfMonth.nearestWeekday !== undefined
            ? { nearestWeekdayToDay: dayOfMonth.nearestWeekday }
            : {}),
        lastWeekdayOfMonth: dayOfMonth.lastWeekday,
        ...(dayOfWeek.nth.length > 0
            ? { nthWeekdayOfMonth: dayOfWeek.nth }
            : {}),
        ...(dayOfWeek.lastOfWeekday.length > 0
            ? { lastWeekdayOfWeekInMonth: dayOfWeek.lastOfWeekday }
            : {}),
    };
}

type CronFieldTextsType = {
    secondText: string;
    minuteText: string;
    hourText: string;
    dayOfMonthText: string;
    monthText: string;
    dayOfWeekText: string;
};

/**
 * The next instants at which a schedule fires.
 *
 * A skipped wall time does not run. A repeated wall time runs once, at the
 * earlier instant.
 *
 * @param start - A matching run at this instant is included.
 * @param end - An exclusive bound. The search also stops after 366 days.
 * @returns The runs, oldest first.
 */
export function upcomingCronRuns({
    schedule,
    start,
    count,
    end,
    timeZone,
    functionName,
}: {
    functionName: string;
    schedule: CronScheduleType;
    start: number;
    count: number;
    end: number | undefined;
    timeZone: string;
}): Date[] {
    const runs: Date[] = [];
    if (
        start % 1_000 === 0 &&
        cronMatches({ schedule, epochMilliseconds: start, timeZone }) &&
        !isLaterRepeatedInstant({
            functionName: functionName,
            epochMilliseconds: start,
            timeZone,
        }) &&
        (end === undefined || start < end)
    ) {
        runs.push(new Date(start));
    }

    let cursor = start;
    const limit = start + 366 * MILLISECONDS_PER_DAY;
    let steps = 0;
    while (runs.length < count && steps < 400_000) {
        const next = nextCandidate({
            functionName: functionName,
            after: cursor,
            schedule,
            timeZone,
        });
        if (
            next === undefined ||
            next > limit ||
            (end !== undefined && next >= end)
        ) {
            break;
        }

        runs.push(new Date(next));
        cursor = next;
        steps += 1;
    }

    return runs;
}

/**
 * Earlier instants at which a schedule fired.
 *
 * @param before - The exclusive end. A run at this instant is not returned.
 * @returns The runs, newest first.
 */
export function earlierCronRuns({
    schedule,
    before,
    count,
    timeZone,
    functionName,
}: {
    functionName: string;
    schedule: CronScheduleType;
    before: number;
    count: number;
    timeZone: string;
}): Date[] {
    const runs: Date[] = [];
    let dayStart = startOfInstant({
        functionName: functionName,
        epochMilliseconds: before - 1,
        unit: "day",
        timeZone,
        weekStartsOn: 1,
    });
    for (let day = 0; day < 400 && runs.length < count; day += 1) {
        const matches = instantsOnDay({
            functionName: functionName,
            dayStart,
            schedule,
            timeZone,
        })
            .filter((instant) => instant < before)
            .reverse();
        for (const instant of matches) {
            runs.push(new Date(instant));
            if (runs.length === count) {
                break;
            }
        }
        dayStart = addDurationToInstant({
            functionName: functionName,
            epochMilliseconds: dayStart,
            duration: { days: -1 },
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        });
    }

    return runs;
}

/**
 * English text for a schedule.
 *
 * @param hourCycle - `"h12"` writes AM/PM. `"h23"` writes 00–23.
 * @returns A sentence such as `At 09:00 AM, Monday through Friday`.
 */
export function describeCronSchedule({
    schedule,
    hourCycle,
}: {
    schedule: CronScheduleType;
    hourCycle: "h12" | "h23";
}): string {
    const minute =
        schedule.minutes.length === 1 ? schedule.minutes[0] : undefined;
    const hour = schedule.hours.length === 1 ? schedule.hours[0] : undefined;
    let clock = "every minute";
    if (hour !== undefined && minute !== undefined) {
        clock = formatClock({ hour, minute, hourCycle });
    } else if (minute !== undefined && schedule.hours.length === 24) {
        clock = `minute ${String(minute).padStart(2, "0")} of every hour`;
    }

    const days = describeDays(schedule);
    return days === "" ? `At ${clock}` : `At ${clock}, ${days}`;
}

/**
 * Splits an expanded expression into its six fields.
 *
 * @returns `undefined` when the field count does not match the `seconds`
 * mode. A five-field expression gets `"0"` as its seconds field.
 */
function splitCronFields({
    expanded,
    seconds,
}: {
    expanded: string;
    seconds: "optional" | "required" | "none";
}): CronFieldTextsType | undefined {
    const fields = expanded.split(" ");

    if (fields.length === 5 && seconds !== "required") {
        fields.unshift("0");
    } else if (fields.length !== 6 || seconds === "none") {
        return undefined;
    }

    const [
        secondText,
        minuteText,
        hourText,
        dayOfMonthText,
        monthText,
        dayOfWeekText,
    ] = fields as [string, string, string, string, string, string];

    return {
        secondText,
        minuteText,
        hourText,
        dayOfMonthText,
        monthText,
        dayOfWeekText,
    };
}

/** @returns The parsed field, or `undefined`. */
function parseDayField({
    text,
    kind,
}: {
    text: string;
    kind: "month" | "week";
}): ParsedDayFieldType | undefined {
    if (text === "*" || text === "?") {
        return {
            values: "any",
            last: false,
            lastWeekday: false,
            nth: [],
            lastOfWeekday: [],
        };
    }

    const pieces = text.split(",");
    const values = new Set<number>();
    let last = false;
    let lastOffset: number | undefined;
    let nearestWeekday: number | undefined;
    let lastWeekday = false;
    const nth: { dayOfWeek: number; occurrence: number }[] = [];
    const lastOfWeekday: number[] = [];
    let sawNumber = false;
    for (const piece of pieces) {
        const lower = piece.toLowerCase();
        if (kind === "month" && lower === "l") {
            last = true;
            continue;
        }

        if (kind === "month" && lower === "lw") {
            lastWeekday = true;
            continue;
        }

        const offset = kind === "month" ? /^l-(\d+)$/i.exec(piece) : null;
        if (offset?.[1] !== undefined) {
            last = true;
            lastOffset = Number(offset[1]);
            continue;
        }

        const nearest = kind === "month" ? /^(\d+)w$/i.exec(piece) : null;
        if (nearest?.[1] !== undefined) {
            const day = Number(nearest[1]);
            if (day < 1 || day > 31 || nearestWeekday !== undefined) {
                return undefined;
            }

            nearestWeekday = day;
            continue;
        }

        const nthMatch =
            kind === "week"
                ? /^([0-7]|sun|mon|tue|wed|thu|fri|sat)#([1-5])$/i.exec(piece)
                : null;
        if (nthMatch?.[1] !== undefined && nthMatch[2] !== undefined) {
            const dayOfWeek = namedWeekday(nthMatch[1]) as number;

            nth.push({
                dayOfWeek: dayOfWeek === 7 ? 0 : dayOfWeek,
                occurrence: Number(nthMatch[2]),
            });
            continue;
        }

        const lastWeekdayMatch =
            kind === "week"
                ? /^([0-7]|sun|mon|tue|wed|thu|fri|sat)l$/i.exec(piece)
                : null;
        if (lastWeekdayMatch?.[1] !== undefined) {
            const dayOfWeek = namedWeekday(lastWeekdayMatch[1]) as number;

            lastOfWeekday.push(dayOfWeek === 7 ? 0 : dayOfWeek);
            continue;
        }

        const numbers = parseNumberField({
            text: piece,
            minimum: kind === "month" ? 1 : 0,
            maximum: kind === "month" ? 31 : 7,
            names: kind === "week" ? weekdayNames : undefined,
        });
        if (numbers === undefined || numbers === "any") return undefined;

        sawNumber = true;
        for (const value of numbers) {
            values.add(kind === "week" && value === 7 ? 0 : value);
        }
    }

    return {
        values: sawNumber
            ? [...values].sort((first, second) => first - second)
            : "any",
        last,
        ...(lastOffset !== undefined ? { lastOffset } : {}),
        ...(nearestWeekday !== undefined ? { nearestWeekday } : {}),
        lastWeekday,
        nth,
        lastOfWeekday,
    };
}

/**
 * @param names - Optional three-letter names, index 0 meaning value 1 for months and 0 for weekdays.
 * @returns The values, `"any"`, or `undefined` when the field is invalid.
 */
function parseNumberField({
    text,
    minimum,
    maximum,
    names,
}: {
    text: string;
    minimum: number;
    maximum: number;
    names?: readonly string[] | undefined;
}): readonly number[] | "any" | undefined {
    if (text === "*") return "any";

    const pieces = text.split(",");
    const values = new Set<number>();
    for (const piece of pieces) {
        const parsed = parsePiece({ piece, minimum, maximum, names });
        if (parsed === undefined) return undefined;

        for (const value of parsed) {
            values.add(value);
        }
    }

    return [...values].sort((first, second) => first - second);
}

function range({
    minimum,
    maximum,
}: {
    minimum: number;
    maximum: number;
}): number[] {
    const values: number[] = [];
    for (let value = minimum; value <= maximum; value += 1) {
        values.push(value);
    }

    return values;
}

/**
 * Whether a schedule fires at an instant.
 *
 * When both the day of the month and the day of the week are restricted,
 * either field matching is enough.
 */
export function cronMatches({
    schedule,
    epochMilliseconds,
    timeZone,
}: {
    schedule: CronScheduleType;
    epochMilliseconds: number;
    timeZone: string;
}): boolean {
    const parts = readDateParts({ epochMilliseconds, timeZone });
    if (!schedule.months.includes(parts.month)) return false;
    if (!schedule.hours.includes(parts.hour)) return false;
    if (!schedule.minutes.includes(parts.minute)) return false;
    if (!schedule.seconds.includes(parts.second)) return false;

    const dayOfMonthRestricted = isDayOfMonthRestricted(schedule);
    const dayOfWeekRestricted = isDayOfWeekRestricted(schedule);
    const dayOfMonthMatches = dayOfMonthMatchesSchedule({ schedule, parts });
    const dayOfWeekMatches = dayOfWeekMatchesSchedule({ schedule, parts });
    if (dayOfMonthRestricted && dayOfWeekRestricted) {
        return dayOfMonthMatches || dayOfWeekMatches;
    }

    if (dayOfMonthRestricted) return dayOfMonthMatches;
    if (dayOfWeekRestricted) return dayOfWeekMatches;

    return true;
}

/**
 * @param after - The exclusive start.
 * @returns The next candidate instant, or `undefined` when the search is exhausted.
 */
function nextCandidate({
    after,
    schedule,
    timeZone,
    functionName,
}: {
    functionName: string;
    after: number;
    schedule: CronScheduleType;
    timeZone: string;
}): number | undefined {
    let cursor = alignForward({ after, schedule, timeZone });
    for (let step = 0; step < 2_000; step += 1) {
        const parts = readDateParts({ epochMilliseconds: cursor, timeZone });
        if (!schedule.months.includes(parts.month)) {
            cursor = firstOfNextListedMonth({
                functionName: functionName,
                year: parts.year,
                month: parts.month,
                schedule,
                timeZone,
            });
            continue;
        }

        if (!dayMatches({ schedule, parts })) {
            cursor = nextDayStart({
                functionName: functionName,
                epochMilliseconds: cursor,
                timeZone,
            });
            continue;
        }

        if (!schedule.hours.includes(parts.hour)) {
            cursor = nextListedHour({
                functionName: functionName,
                epochMilliseconds: cursor,
                hour: parts.hour,
                schedule,
                timeZone,
            });
            continue;
        }

        if (!schedule.minutes.includes(parts.minute)) {
            cursor = nextListedMinute({
                functionName: functionName,
                epochMilliseconds: cursor,
                minute: parts.minute,
                schedule,
                timeZone,
            });
            continue;
        }

        if (!schedule.seconds.includes(parts.second)) {
            cursor += 1_000;
            continue;
        }

        if (
            isLaterRepeatedInstant({
                functionName: functionName,
                epochMilliseconds: cursor,
                timeZone,
            })
        ) {
            // Every instant of a repeated hour is skipped, so move a minute at a time.
            cursor = (Math.floor(cursor / 60_000) + 1) * 60_000;
            continue;
        }

        return cursor;
    }

    return undefined;
}

function isLaterRepeatedInstant({
    epochMilliseconds,
    timeZone,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    timeZone: string;
}): boolean {
    const parts = readDateParts({ epochMilliseconds, timeZone });
    const earlier = instantFromWallTime({
        functionName: functionName,
        parts,
        timeZone,
        disambiguation: "earlier",
    });

    return Math.abs(earlier - epochMilliseconds) > 1_000;
}

/** @returns Matching instants on that day, oldest first. */
function instantsOnDay({
    dayStart,
    schedule,
    timeZone,
    functionName,
}: {
    functionName: string;
    dayStart: number;
    schedule: CronScheduleType;
    timeZone: string;
}): number[] {
    const parts = readDateParts({ epochMilliseconds: dayStart, timeZone });
    if (
        !schedule.months.includes(parts.month) ||
        !dayMatches({ schedule, parts })
    ) {
        return [];
    }

    const instants: number[] = [];

    for (const hour of schedule.hours) {
        for (const minute of schedule.minutes) {
            for (const second of schedule.seconds) {
                const instant = readScheduledInstant({
                    functionName: functionName,
                    parts: { ...parts, hour, minute, second },
                    timeZone,
                });
                if (instant !== undefined) instants.push(instant);
            }
        }
    }

    return instants;
}

/** @param hour - The hour from 0 through 23. */
function formatClock({
    hour,
    minute,
    hourCycle,
}: {
    hour: number;
    minute: number;
    hourCycle: "h12" | "h23";
}): string {
    const paddedMinute = String(minute).padStart(2, "0");
    if (hourCycle === "h23") {
        return `${String(hour).padStart(2, "0")}:${paddedMinute}`;
    }

    const period = hour < 12 ? "AM" : "PM";
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;

    return `${String(hour12).padStart(2, "0")}:${paddedMinute} ${period}`;
}

/**
 * @returns The day clause, or an empty string when the schedule is every day.
 */
function describeDays(schedule: CronScheduleType): string {
    if (
        schedule.daysOfWeek !== "any" &&
        schedule.daysOfWeek.length > 0 &&
        schedule.daysOfMonth === "any"
    ) {
        const labels = schedule.daysOfWeek.map(
            (day) => weekdayLabels[day] as string,
        );
        if (isContiguous(schedule.daysOfWeek) && labels.length > 1) {
            return `${labels[0]} through ${labels[labels.length - 1]}`;
        }

        return labels.join(" and ");
    }

    return "";
}

/** @returns The expanded values, or `undefined`. */
function parsePiece({
    piece,
    minimum,
    maximum,
    names,
}: {
    piece: string;
    minimum: number;
    maximum: number;
    names?: readonly string[] | undefined;
}): number[] | undefined {
    const [span = "", stepText] = piece.split("/");
    if (span.length === 0 || piece.split("/").length > 2) return undefined;

    const step = stepText === undefined ? 1 : Number(stepText);
    if (!Number.isInteger(step) || step < 1) return undefined;

    let start = minimum;
    let end = maximum;
    if (span !== "*") {
        const bounds = span.split("-");
        if (bounds.length > 2) return undefined;

        const parsedStart = namedNumber({
            text: bounds[0] as string,
            minimum,
            maximum,
            names,
        });
        const parsedEnd =
            bounds.length === 2
                ? namedNumber({
                      text: bounds[1] as string,
                      minimum,
                      maximum,
                      names,
                  })
                : parsedStart;
        if (
            parsedStart === undefined ||
            parsedEnd === undefined ||
            parsedEnd < parsedStart
        ) {
            return undefined;
        }
        start = parsedStart;
        end = parsedEnd;
    }

    const values: number[] = [];
    for (let value = start; value <= end; value += step) {
        values.push(value);
    }

    return values;
}

/** @returns The cron weekday, with Sunday kept as 0 or 7, or `undefined`. */
function namedWeekday(text: string): number | undefined {
    return namedNumber({ text, minimum: 0, maximum: 7, names: weekdayNames });
}

/**
 * @param after - The exclusive start.
 * @returns The first second or minute boundary strictly after `after`.
 */
function alignForward({
    after,
    schedule,
    timeZone,
}: {
    after: number;
    schedule: CronScheduleType;
    timeZone: string;
}): number {
    const usesSeconds =
        schedule.seconds.length !== 1 || schedule.seconds[0] !== 0;
    if (usesSeconds) return Math.floor(after / 1_000) * 1_000 + 1_000;

    // Elapsed arithmetic keeps a repeated clock hour on the instant it is in.
    const parts = readDateParts({ epochMilliseconds: after, timeZone });
    const minuteStart = after - parts.second * 1_000 - parts.millisecond;

    return minuteStart + 60_000;
}

function firstOfNextListedMonth({
    year,
    month,
    schedule,
    timeZone,
    functionName,
}: {
    functionName: string;
    year: number;
    month: number;
    schedule: CronScheduleType;
    timeZone: string;
}): number {
    for (let offset = 1; offset <= 12; offset += 1) {
        const nextMonth = ((month - 1 + offset) % 12) + 1;
        const nextYear = year + Math.floor((month - 1 + offset) / 12);
        if (schedule.months.includes(nextMonth)) {
            return instantFromWallTime({
                functionName: functionName,
                parts: {
                    year: nextYear,
                    month: nextMonth,
                    day: 1,
                    hour: 0,
                    minute: 0,
                    second: 0,
                    millisecond: 0,
                },
                timeZone,
                disambiguation: "compatible",
            });
        }
    }

    return instantFromWallTime({
        functionName: functionName,
        parts: {
            year: year + 1,
            month: 1,
            day: 1,
            hour: 0,
            minute: 0,
            second: 0,
            millisecond: 0,
        },
        timeZone,
        disambiguation: "compatible",
    });
}

function dayMatches({
    schedule,
    parts,
}: {
    schedule: CronScheduleType;
    parts: { year: number; month: number; day: number; weekday: number };
}): boolean {
    const dayOfMonthRestricted = isDayOfMonthRestricted(schedule);
    const dayOfWeekRestricted = isDayOfWeekRestricted(schedule);
    if (dayOfMonthRestricted && dayOfWeekRestricted) {
        return (
            dayOfMonthMatchesSchedule({ schedule, parts }) ||
            dayOfWeekMatchesSchedule({ schedule, parts })
        );
    }

    if (dayOfMonthRestricted) {
        return dayOfMonthMatchesSchedule({ schedule, parts });
    }

    if (dayOfWeekRestricted) {
        return dayOfWeekMatchesSchedule({ schedule, parts });
    }

    return true;
}

function dayOfWeekMatchesSchedule({
    schedule,
    parts,
}: {
    schedule: CronScheduleType;
    parts: { year: number; month: number; day: number; weekday: number };
}): boolean {
    const cronWeekday = parts.weekday === 7 ? 0 : parts.weekday;
    if (
        schedule.daysOfWeek !== "any" &&
        schedule.daysOfWeek.includes(cronWeekday)
    ) {
        return true;
    }

    const occurrence = Math.floor((parts.day - 1) / 7) + 1;
    if (
        schedule.nthWeekdayOfMonth?.some(
            (item) =>
                item.dayOfWeek === cronWeekday &&
                item.occurrence === occurrence,
        )
    ) {
        return true;
    }

    if (schedule.lastWeekdayOfWeekInMonth?.includes(cronWeekday)) {
        const length = daysInGregorianMonth({
            year: parts.year,
            month: parts.month,
        });

        return parts.day + 7 > length;
    }

    return false;
}

function dayOfMonthMatchesSchedule({
    schedule,
    parts,
}: {
    schedule: CronScheduleType;
    parts: { year: number; month: number; day: number; weekday: number };
}): boolean {
    if (
        schedule.daysOfMonth !== "any" &&
        schedule.daysOfMonth.includes(parts.day)
    ) {
        return true;
    }

    const length = daysInGregorianMonth({
        year: parts.year,
        month: parts.month,
    });
    if (schedule.lastDayOfMonth) {
        const offset = schedule.lastDayOfMonthOffset ?? 0;
        if (parts.day === length - offset) return true;
    }

    if (
        schedule.lastWeekdayOfMonth &&
        parts.day === lastWeekday({ year: parts.year, month: parts.month })
    ) {
        return true;
    }

    if (schedule.nearestWeekdayToDay !== undefined) {
        return (
            parts.day ===
            nearestWeekday({
                year: parts.year,
                month: parts.month,
                day: schedule.nearestWeekdayToDay,
            })
        );
    }

    return false;
}

/** @param day - The day `n` in `nW`. */
function nearestWeekday({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): number {
    const length = daysInGregorianMonth({ year, month });
    const bounded = Math.min(day, length);
    const weekday = weekdayOf({ year, month, day: bounded });
    if (weekday === 6) return bounded === 1 ? 3 : bounded - 1;
    if (weekday === 7) return bounded === length ? bounded - 2 : bounded + 1;

    return bounded;
}

function lastWeekday({ year, month }: { year: number; month: number }): number {
    const length = daysInGregorianMonth({ year, month });
    const weekday = weekdayOf({ year, month, day: length });
    if (weekday === 6) return length - 1;
    if (weekday === 7) return length - 2;

    return length;
}

function weekdayOf({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): number {
    const instant = Date.UTC(year, month - 1, day);
    const date = new Date(instant);
    if (year >= 0 && year < 100) {
        date.setUTCFullYear(year, month - 1, day);
    }

    const utc = date.getUTCDay();
    return utc === 0 ? 7 : utc;
}

function isDayOfWeekRestricted(schedule: CronScheduleType): boolean {
    return (
        schedule.daysOfWeek !== "any" ||
        (schedule.nthWeekdayOfMonth?.length ?? 0) > 0 ||
        (schedule.lastWeekdayOfWeekInMonth?.length ?? 0) > 0
    );
}

function isDayOfMonthRestricted(schedule: CronScheduleType): boolean {
    return (
        schedule.daysOfMonth !== "any" ||
        schedule.lastDayOfMonth ||
        schedule.nearestWeekdayToDay !== undefined ||
        schedule.lastWeekdayOfMonth
    );
}

/** @returns The next listed minute, or the next hour when none remain. */
function nextListedMinute({
    epochMilliseconds,
    minute,
    schedule,
    timeZone,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    minute: number;
    schedule: CronScheduleType;
    timeZone: string;
}): number {
    const nextMinute = schedule.minutes.find((value) => value > minute);
    const parts = readDateParts({ epochMilliseconds, timeZone });
    if (nextMinute === undefined) {
        return nextListedHour({
            functionName: functionName,
            epochMilliseconds,
            hour: parts.hour,
            schedule: {
                ...schedule,
                hours: schedule.hours.filter((value) => value > parts.hour),
            },
            timeZone,
        });
    }

    return wallInstantNotBefore({
        functionName: functionName,
        parts: { ...parts, minute: nextMinute, second: 0, millisecond: 0 },
        timeZone,
        epochMilliseconds,
    });
}

/** @returns The next listed hour, or the next day when none remain. */
function nextListedHour({
    epochMilliseconds,
    hour,
    schedule,
    timeZone,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    hour: number;
    schedule: CronScheduleType;
    timeZone: string;
}): number {
    const nextHour = schedule.hours.find((value) => value > hour);
    const parts = readDateParts({ epochMilliseconds, timeZone });
    if (nextHour === undefined) {
        return nextDayStart({
            functionName: functionName,
            epochMilliseconds,
            timeZone,
        });
    }

    return wallInstantNotBefore({
        functionName: functionName,
        parts: {
            ...parts,
            hour: nextHour,
            minute: 0,
            second: 0,
            millisecond: 0,
        },
        timeZone,
        epochMilliseconds,
    });
}

/**
 * @returns The first instant of the civil day after the one that contains
 * `epochMilliseconds`, even when midnight of either day does not exist.
 */
function nextDayStart({
    epochMilliseconds,
    timeZone,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    timeZone: string;
}): number {
    return adjacentDayStart({
        functionName: functionName,
        dayStart: epochMilliseconds,
        direction: 1,
        timeZone,
    });
}

/**
 * Converts one candidate wall time to an instant.
 *
 * A repeated wall time resolves to its earlier instant.
 *
 * @returns `undefined` when a zone transition skips or shifts the wall time.
 */
function readScheduledInstant({
    parts,
    timeZone,
    functionName,
}: {
    functionName: string;
    parts: DatePartsType;
    timeZone: string;
}): number | undefined {
    const instant = instantFromWallTime({
        functionName: functionName,
        parts: { ...parts, millisecond: 0 },
        timeZone,
        disambiguation: "earlier",
    });
    const resolved = readDateParts({
        epochMilliseconds: instant,
        timeZone,
    });
    const readsBackUnchanged =
        resolved.hour === parts.hour &&
        resolved.minute === parts.minute &&
        resolved.second === parts.second &&
        resolved.day === parts.day;

    return readsBackUnchanged ? instant : undefined;
}

function isContiguous(values: readonly number[]): boolean {
    for (let index = 1; index < values.length; index += 1) {
        if (values[index] !== (values[index - 1] as number) + 1) return false;
    }

    return true;
}

/**
 * @param names - Optional names. Index 0 is `minimum` when minimum is 0, otherwise index 0 is 1.
 * @returns The number, or `undefined`.
 */
function namedNumber({
    text,
    minimum,
    maximum,
    names,
}: {
    text: string;
    minimum: number;
    maximum: number;
    names?: readonly string[] | undefined;
}): number | undefined {
    const nameIndex = names?.indexOf(text.toLowerCase()) ?? -1;
    const value =
        nameIndex >= 0 ? nameIndex + (minimum === 0 ? 0 : 1) : Number(text);
    if (!Number.isInteger(value) || value < minimum || value > maximum) {
        return undefined;
    }

    return value;
}

/**
 * The instant of a wall time later in the same day.
 *
 * A repeated wall time has two instants. The earlier one is used unless it
 * is before `epochMilliseconds`, which happens when the search is already
 * inside the later repeat.
 */
function wallInstantNotBefore({
    parts,
    timeZone,
    epochMilliseconds,
    functionName,
}: {
    functionName: string;
    parts: GregorianPartsType;
    timeZone: string;
    epochMilliseconds: number;
}): number {
    const compatible = instantFromWallTime({
        functionName: functionName,
        parts,
        timeZone,
        disambiguation: "compatible",
    });
    if (compatible >= epochMilliseconds) return compatible;

    return instantFromWallTime({
        functionName: functionName,
        parts,
        timeZone,
        disambiguation: "later",
    });
}
