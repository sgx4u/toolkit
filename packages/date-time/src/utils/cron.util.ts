import type { CronScheduleType } from "../types/cron.type.js";
import type { DatePartsType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { createDayClock } from "./civil-day.util.js";
import type { DayClockType } from "./civil-day.util.js";
import { dateFromInstant } from "./date-input.util.js";
import {
    describeNumberRuns,
    formatOrdinal,
    joinWithAnd,
} from "./description.util.js";
import {
    longMonthNames,
    longWeekdayNames,
    padTwoDigits,
} from "./english-names.util.js";
import {
    daysInGregorianMonth,
    gregorianDateFromDayNumber,
    gregorianDayNumber,
    isoWeekdayNumber,
} from "./gregorian.util.js";
import type { GregorianPartsType } from "./gregorian.util.js";
import { isIntegerList } from "./integer-list.util.js";
import {
    findWallTimeInstants,
    instantFromWallTime,
    maximumEpochMilliseconds,
    readDateParts,
} from "./time-zone.util.js";
import { firstInstantAtWallTime } from "./wall-time.util.js";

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

const nicknames: ReadonlyMap<string, string> = /* @__PURE__ */ new Map([
    ["@yearly", "0 0 1 1 *"],
    ["@annually", "0 0 1 1 *"],
    ["@monthly", "0 0 1 * *"],
    ["@weekly", "0 0 * * 0"],
    ["@daily", "0 0 * * *"],
    ["@midnight", "0 0 * * *"],
    ["@hourly", "0 * * * *"],
]);

/** A parsed day field, including cron's last-day and nth-weekday marks. */
type ParsedDayFieldType = {
    values: readonly number[] | "any";
    lastOffsets: number[];
    nearestWeekday?: number;
    lastWeekday: boolean;
    nth: { dayOfWeek: number; occurrence: number }[];
    lastOfWeekday: number[];
};

/**
 * Parses a cron expression.
 *
 * A nickname such as `@daily` is accepted in every mode.
 * @returns The schedule, or `undefined` when the text is not a cron expression.
 */
export function parseCronText({
    expression,
    seconds = "optional",
}: {
    expression: string;
    seconds?: "optional" | "required" | "none" | undefined;
}): CronScheduleType | undefined {
    const trimmed = expression.trim().replace(/\s+/g, " ");
    const nickname = nicknames.get(trimmed.toLowerCase());
    const fieldTexts = splitCronFields({
        expanded: nickname ?? trimmed,
        seconds: nickname === undefined ? seconds : "optional",
    });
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

    return normalizeSchedule({
        expression: trimmed,
        seconds: secondValues,
        minutes,
        hours,
        daysOfMonth: dayOfMonth.values,
        months,
        daysOfWeek: dayOfWeek.values,
        ...(dayOfMonth.lastOffsets.length > 0
            ? { lastDayOffsets: dayOfMonth.lastOffsets }
            : {}),
        ...(dayOfMonth.nearestWeekday !== undefined
            ? { nearestWeekdayToDay: dayOfMonth.nearestWeekday }
            : {}),
        lastWeekdayOfMonth: dayOfMonth.lastWeekday,
        // As cron does: a day field that starts with `*` does not restrict.
        ...(/^\*./.test(dayOfMonthText) || /^\*./.test(dayOfWeekText)
            ? { matchesBothDayFields: true }
            : {}),
        ...(dayOfWeek.nth.length > 0
            ? { nthWeekdayOfMonth: dayOfWeek.nth }
            : {}),
        ...(dayOfWeek.lastOfWeekday.length > 0
            ? { lastWeekdayOfWeekInMonth: dayOfWeek.lastOfWeekday }
            : {}),
    });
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
 * Reads a schedule argument.
 *
 * @returns The schedule, or `undefined` when the text does not parse or the
 * object is not a parsed schedule.
 */
export function readCronSchedule({
    schedule,
}: {
    schedule: string | CronScheduleType;
}): CronScheduleType | undefined {
    if (typeof schedule === "string") {
        return parseCronText({ expression: schedule });
    }

    return isCronSchedule(schedule) ? normalizeSchedule(schedule) : undefined;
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

/** @returns The values of a field, or `undefined` when it is invalid. */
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
}): readonly number[] | undefined {
    const pieces = text.split(",");
    const values = new Set<number>();
    for (const piece of pieces) {
        const parsed = parsePiece({ piece, minimum, maximum, names });
        if (parsed === undefined) return undefined;

        for (const value of parsed) {
            values.add(value);
        }
    }

    return [...values];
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
            lastOffsets: [],
            lastWeekday: false,
            nth: [],
            lastOfWeekday: [],
        };
    }

    const pieces = text.split(",");
    const values = new Set<number>();
    const lastOffsets = new Set<number>();
    let nearestWeekday: number | undefined;
    let lastWeekday = false;
    const nth: { dayOfWeek: number; occurrence: number }[] = [];
    const lastOfWeekday: number[] = [];
    let sawNumber = false;
    for (const piece of pieces) {
        const lower = piece.toLowerCase();
        if (kind === "month" && lower === "l") {
            lastOffsets.add(0);
            continue;
        }

        if (kind === "month" && lower === "lw") {
            lastWeekday = true;
            continue;
        }

        const offset = kind === "month" ? /^l-(\d+)$/i.exec(piece) : null;
        if (offset?.[1] !== undefined) {
            if (Number(offset[1]) > 30) return undefined;

            lastOffsets.add(Number(offset[1]));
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

        // A day field is `*` on its own only, not as one item of a list.
        if (piece === "*") return undefined;

        const numbers = parseNumberField({
            text: piece,
            minimum: kind === "month" ? 1 : 0,
            maximum: kind === "month" ? 31 : 7,
            names: kind === "week" ? weekdayNames : undefined,
        });
        if (numbers === undefined) return undefined;

        sawNumber = true;
        for (const value of numbers) {
            values.add(kind === "week" && value === 7 ? 0 : value);
        }
    }

    return {
        values: sawNumber ? [...values] : "any",
        lastOffsets: [...lastOffsets],
        ...(nearestWeekday !== undefined ? { nearestWeekday } : {}),
        lastWeekday,
        nth,
        lastOfWeekday,
    };
}

/** A copy of a schedule with every list sorted and free of repeats. */
function normalizeSchedule(schedule: CronScheduleType): CronScheduleType {
    const sorted = (values: readonly number[]): number[] =>
        [...new Set(values)].sort((first, second) => first - second);
    const nth = [
        ...new Map(
            (schedule.nthWeekdayOfMonth ?? []).map(
                ({ dayOfWeek, occurrence }) => [
                    `${dayOfWeek}#${occurrence}`,
                    { dayOfWeek, occurrence },
                ],
            ),
        ).values(),
    ].sort(
        (first, second) =>
            first.dayOfWeek - second.dayOfWeek ||
            first.occurrence - second.occurrence,
    );

    return {
        ...schedule,
        seconds: sorted(schedule.seconds),
        minutes: sorted(schedule.minutes),
        hours: sorted(schedule.hours),
        months: sorted(schedule.months),
        daysOfMonth:
            schedule.daysOfMonth === "any"
                ? "any"
                : sorted(schedule.daysOfMonth),
        daysOfWeek:
            schedule.daysOfWeek === "any" ? "any" : sorted(schedule.daysOfWeek),
        ...(schedule.lastDayOffsets === undefined
            ? {}
            : { lastDayOffsets: sorted(schedule.lastDayOffsets) }),
        ...(schedule.lastWeekdayOfWeekInMonth === undefined
            ? {}
            : {
                  lastWeekdayOfWeekInMonth: sorted(
                      schedule.lastWeekdayOfWeekInMonth,
                  ),
              }),
        ...(schedule.nthWeekdayOfMonth === undefined
            ? {}
            : { nthWeekdayOfMonth: nth }),
    };
}

/** The list fields of a schedule: name, smallest value, largest value, and the values besides a list that count. */
const scheduleLists: readonly (readonly [
    string,
    number,
    number,
    readonly unknown[],
])[] = [
    ["seconds", 0, 59, []],
    ["minutes", 0, 59, []],
    ["hours", 0, 23, []],
    ["months", 1, 12, []],
    ["daysOfMonth", 1, 31, ["any"]],
    ["daysOfWeek", 0, 6, ["any"]],
    ["lastDayOffsets", 0, 30, [undefined]],
    ["lastWeekdayOfWeekInMonth", 0, 6, [undefined]],
];

/** Whether an object has the fields of a parsed schedule. */
function isCronSchedule(value: CronScheduleType): boolean {
    const nth = value.nthWeekdayOfMonth;

    return (
        scheduleLists.every(
            ([key, minimum, maximum, others]) =>
                others.includes(value[key as keyof CronScheduleType]) ||
                isIntegerList({
                    value: value[
                        key as keyof CronScheduleType
                    ] as readonly number[],
                    minimum,
                    maximum,
                }),
        ) &&
        (value.nearestWeekdayToDay === undefined ||
            isIntegerList({
                value: [value.nearestWeekdayToDay],
                minimum: 1,
                maximum: 31,
            })) &&
        (nth === undefined ||
            (isIntegerList({
                value: nth.map((item) => item.dayOfWeek),
                minimum: 0,
                maximum: 6,
            }) &&
                isIntegerList({
                    value: nth.map((item) => item.occurrence),
                    minimum: 1,
                    maximum: 5,
                })))
    );
}

/**
 * How far the searches look, in milliseconds: 400 Gregorian years. The dates
 * and weekdays of the calendar repeat after that, so a schedule that can
 * match at all does within it. The longest gaps are a 29 February that skips
 * a century year (eight years) and a numbered weekday of February (28 years,
 * or 40 across a century year).
 */
const searchHorizon = /* @__PURE__ */ (() => 146_097 * MILLISECONDS_PER_DAY)();

/**
 * The next instants at which a schedule fires.
 *
 * A skipped wall time does not run. A repeated wall time runs once, at the
 * earlier instant.
 *
 * @returns The runs, oldest first.
 */
export function upcomingCronRuns({
    schedule,
    start,
    count,
    end,
    timeZone,
}: {
    schedule: CronScheduleType;
    start: number;
    count: number;
    end: number | undefined;
    timeZone: string;
}): Date[] {
    const runs: Date[] = [];
    if (
        cronMatches({
            schedule,
            epochMilliseconds: start,
            timeZone,
        }) &&
        (end === undefined || start < end)
    ) {
        runs.push(new Date(start));
    }

    let cursor = start;
    const limit = start + searchHorizon;
    while (runs.length < count) {
        const next = nextCandidate({
            after: cursor,
            schedule,
            timeZone,
            lastDay: Math.floor(limit / MILLISECONDS_PER_DAY) + 1,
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
    }

    return runs;
}

/**
 * Earlier instants at which a schedule fired.
 *
 * The search goes back 400 years from `before`.
 *
 * @returns The runs, newest first.
 */
export function earlierCronRuns({
    schedule,
    before,
    after,
    count,
    timeZone,
}: {
    schedule: CronScheduleType;
    before: number;
    after: number | undefined;
    count: number;
    timeZone: string;
}): Date[] {
    const runs: Date[] = [];
    const lowest = Math.max(
        -maximumEpochMilliseconds,
        before - searchHorizon,
        after === undefined ? Number.NEGATIVE_INFINITY : after + 1,
    );
    const lastParts = readDateParts({
        epochMilliseconds: before - 1,
        timeZone,
    });
    const lastIsRepeated =
        laterRepeatedShift({ epochMilliseconds: before - 1, timeZone }) > 0;
    const firstDay = Math.floor(lowest / MILLISECONDS_PER_DAY) - 1;
    const clock = createDayClock({ timeZone });
    let day = gregorianDayNumber(lastParts);
    while (runs.length < count && day >= firstDay) {
        const matching = previousMatchingDay({
            schedule,
            dayNumber: day,
            firstDay,
        });
        if (matching === undefined) break;

        const dayStart = clock.startOf({ day: matching });

        // A day that a zone skips whole, as Samoa skipped 30 December 2011,
        // starts where the next day does and has no runs of its own.
        if (clock.dayOf({ epochMilliseconds: dayStart }) !== matching) {
            day = matching - 1;
            continue;
        }

        // This day and every earlier one end before `lowest`.
        if (clock.startOf({ day: matching + 1 }) <= lowest) break;

        for (const instant of latestInstantsOnDay({
            dayStart,
            schedule,
            timeZone,
            before,
            lowest,
            needed: count - runs.length,
            lastParts,
            lastIsRepeated,
        })) {
            runs.push(new Date(instant));
        }

        day = matching - 1;
    }

    return runs;
}

/** How long after its first pass a repeated wall time is, or `0` for any other time. */
function laterRepeatedShift({
    epochMilliseconds,
    timeZone,
}: {
    epochMilliseconds: number;
    timeZone: string;
}): number {
    const parts = readDateParts({ epochMilliseconds, timeZone });
    const earlier = instantFromWallTime({
        parts,
        timeZone,
        disambiguation: "earlier",
    }) as number;
    const shift = epochMilliseconds - earlier;

    return shift > 1_000 ? shift : 0;
}

/** @returns The last day from `dayNumber` back to `firstDay` that the schedule keeps, or `undefined`. */
function previousMatchingDay({
    schedule,
    dayNumber,
    firstDay,
}: {
    schedule: CronScheduleType;
    dayNumber: number;
    firstDay: number;
}): number | undefined {
    for (let day = dayNumber; day >= firstDay;) {
        const parts = civilDay(day);
        if (!schedule.months.includes(parts.month)) {
            day = gregorianDayNumber({ ...parts, day: 1 }) - 1;
        } else if (dayMatches({ schedule, parts })) {
            return day;
        } else {
            day -= 1;
        }
    }

    return undefined;
}

/**
 * The calendar date of a day number, with its weekday.
 */
function civilDay(dayNumber: number): {
    year: number;
    month: number;
    day: number;
    weekday: number;
} {
    const date = gregorianDateFromDayNumber(dayNumber);

    return { ...date, weekday: isoWeekdayNumber(date) };
}

/**
 * English text for a schedule.
 *
 * Every field is written, so two schedules that fire at different times
 * read differently.
 *
 * @returns A sentence such as `At 09:00 AM, Monday through Friday`.
 */
export function describeCronSchedule({
    schedule,
    hourCycle,
}: {
    schedule: CronScheduleType;
    hourCycle: "h12" | "h23";
}): string {
    return [
        describeTime({ schedule, hourCycle }),
        describeDays(schedule),
        schedule.months.length === 12
            ? ""
            : `in ${describeNumberRuns({
                  values: schedule.months,
                  label: (month) => longMonthNames[month - 1] as string,
              })}`,
    ]
        .filter((clause) => clause !== "")
        .join(", ");
}

/**
 * Whether a schedule fires at an instant.
 *
 * The instant must be a whole second. When both the day of the month and
 * the day of the week are restricted, either field matching is enough, unless
 * the schedule has `matchesBothDayFields`. The later pass through a repeated
 * wall time does not fire.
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
    if (epochMilliseconds % 1_000 !== 0) return false;

    const parts = readDateParts({ epochMilliseconds, timeZone });

    return (
        schedule.months.includes(parts.month) &&
        schedule.hours.includes(parts.hour) &&
        schedule.minutes.includes(parts.minute) &&
        schedule.seconds.includes(parts.second) &&
        dayMatches({ schedule, parts }) &&
        laterRepeatedShift({ epochMilliseconds, timeZone }) === 0
    );
}

/**
 * @returns The next candidate instant, or `undefined` when the search is exhausted.
 */
function nextCandidate({
    after,
    schedule,
    timeZone,
    lastDay,
}: {
    after: number;
    schedule: CronScheduleType;
    timeZone: string;
    lastDay: number;
}): number | undefined {
    const clock = createDayClock({ timeZone });
    let cursor = alignForward({ after, schedule, timeZone });
    // Every step moves the cursor on, and the search ends at the last day.
    for (;;) {
        if (
            dateFromInstant(cursor) === undefined ||
            cursor > (lastDay + 1) * MILLISECONDS_PER_DAY
        ) {
            return undefined;
        }

        const parts = readDateParts({ epochMilliseconds: cursor, timeZone });
        if (
            !schedule.months.includes(parts.month) ||
            !dayMatches({ schedule, parts })
        ) {
            const nextDay = nextMatchingDay({
                schedule,
                dayNumber: gregorianDayNumber(parts) + 1,
                lastDay,
            });
            if (nextDay === undefined) return undefined;

            cursor = clock.startOf({ day: nextDay });
            continue;
        }

        if (
            !schedule.hours.includes(parts.hour) ||
            !schedule.minutes.includes(parts.minute)
        ) {
            cursor = nextListedMinute({
                epochMilliseconds: cursor,
                parts,
                schedule,
                timeZone,
                clock,
            });
            continue;
        }

        if (!schedule.seconds.includes(parts.second)) {
            const nextSecond = schedule.seconds.find(
                (value) => value > parts.second,
            );
            cursor +=
                nextSecond === undefined
                    ? 60_000 - parts.second * 1_000
                    : (nextSecond - parts.second) * 1_000;
            continue;
        }

        const repeat = laterRepeatedShift({
            epochMilliseconds: cursor,
            timeZone,
        });
        if (repeat > 0) {
            // The instants of a repeated stretch are skipped, so go to its end.
            cursor = endOfRepeatedStretch({
                epochMilliseconds: cursor,
                shift: repeat,
                timeZone,
            });
            continue;
        }

        return cursor;
    }
}

/**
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

/**
 * @returns The first day from `dayNumber` through `lastDay` that the schedule
 * keeps, or `undefined`. It reads no zone, and skips a month the schedule
 * leaves out whole, so a schedule that never matches is ruled out cheaply.
 */
function nextMatchingDay({
    schedule,
    dayNumber,
    lastDay,
}: {
    schedule: CronScheduleType;
    dayNumber: number;
    lastDay: number;
}): number | undefined {
    for (let day = dayNumber; day <= lastDay;) {
        const parts = civilDay(day);
        if (!schedule.months.includes(parts.month)) {
            day = gregorianDayNumber({
                year: parts.year + Math.floor(parts.month / 12),
                month: (parts.month % 12) + 1,
                day: 1,
            });
        } else if (dayMatches({ schedule, parts })) {
            return day;
        } else {
            day += 1;
        }
    }

    return undefined;
}

/**
 * @returns The first listed minute after the wall time `parts`, or the start
 * of the next day when the day has none left.
 */
function nextListedMinute({
    epochMilliseconds,
    parts,
    schedule,
    timeZone,
    clock,
}: {
    epochMilliseconds: number;
    parts: DatePartsType;
    schedule: CronScheduleType;
    timeZone: string;
    clock: DayClockType;
}): number {
    const minute = schedule.hours.includes(parts.hour)
        ? schedule.minutes.find((value) => value > parts.minute)
        : undefined;
    const hour =
        minute === undefined
            ? schedule.hours.find((value) => value > parts.hour)
            : parts.hour;
    if (hour === undefined) {
        return clock.startOf({ day: gregorianDayNumber(parts) + 1 });
    }

    return wallInstantNotBefore({
        parts: {
            ...parts,
            hour,
            minute: minute ?? 0,
            second: 0,
            millisecond: 0,
        },
        timeZone,
        epochMilliseconds,
    });
}

/**
 * @returns The first instant after the later pass of a repeated stretch that
 * holds `epochMilliseconds`. The stretch is `shift` long.
 */
function endOfRepeatedStretch({
    epochMilliseconds,
    shift,
    timeZone,
}: {
    epochMilliseconds: number;
    shift: number;
    timeZone: string;
}): number {
    let low = epochMilliseconds;
    let high = epochMilliseconds + shift;
    while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (
            laterRepeatedShift({
                epochMilliseconds: middle,
                timeZone,
            }) > 0
        ) {
            low = middle;
        } else {
            high = middle;
        }
    }

    return high;
}

/**
 * The scheduled instants on one matching day, newest first.
 *
 * On the day of `before`, times after its wall time are not tried, unless
 * `before` is in the later pass of a repeated time. Then only whole hours that
 * start at or after `before` are skipped, because the earlier pass of the same
 * hour has later wall times that are still before `before`.
 */
function latestInstantsOnDay({
    dayStart,
    schedule,
    timeZone,
    before,
    lowest,
    needed,
    lastParts,
    lastIsRepeated,
}: {
    dayStart: number;
    schedule: CronScheduleType;
    timeZone: string;
    before: number;
    lowest: number;
    needed: number;
    lastParts: DatePartsType;
    lastIsRepeated: boolean;
}): number[] {
    const parts = readDateParts({ epochMilliseconds: dayStart, timeZone });
    const instants: number[] = [];
    const isLastDay =
        parts.year === lastParts.year &&
        parts.month === lastParts.month &&
        parts.day === lastParts.day;
    for (const hour of [...schedule.hours].reverse()) {
        if (isLastDay && hour > lastParts.hour) {
            // A later hour on the clock is not over yet.
            if (!lastIsRepeated) continue;

            // In the later pass of a repeated hour, a later hour on the clock
            // can still have earlier instants, when the zone repeats more than
            // one hour. Its first wall time is its earliest instant, so an
            // hour that starts at or after `before` has nothing to return, and
            // neither has any hour after it.
            const hourStart = instantFromWallTime({
                parts: {
                    ...parts,
                    hour,
                    minute: 0,
                    second: 0,
                    millisecond: 0,
                },
                timeZone,
                disambiguation: "earlier",
            }) as number;
            if (hourStart >= before) continue;
        }

        const inLastHour =
            isLastDay && !lastIsRepeated && hour === lastParts.hour;
        for (const minute of [...schedule.minutes].reverse()) {
            if (inLastHour && minute > lastParts.minute) continue;

            const inLastMinute = inLastHour && minute === lastParts.minute;
            for (const second of [...schedule.seconds].reverse()) {
                if (instants.length >= needed) return instants;
                if (inLastMinute && second > lastParts.second) continue;

                const instant = readScheduledInstant({
                    parts: { ...parts, hour, minute, second },
                    timeZone,
                });

                // The times only get earlier, so nothing below `lowest` is left.
                if (instant !== undefined && instant < lowest) return instants;

                if (instant !== undefined && instant < before) {
                    instants.push(instant);
                }
            }
        }
    }

    return instants;
}

/** @returns Text such as `At 09:00 AM` or `At minute 05 of every hour`. */
function describeTime({
    schedule,
    hourCycle,
}: {
    schedule: CronScheduleType;
    hourCycle: "h12" | "h23";
}): string {
    const { seconds, minutes, hours } = schedule;
    const second = seconds.length === 1 ? seconds[0] : undefined;
    const minute = minutes.length === 1 ? minutes[0] : undefined;
    const hour = hours.length === 1 ? hours[0] : undefined;
    if (hour !== undefined && minute !== undefined && second !== undefined) {
        return `At ${formatClock({ hour, minute, second, hourCycle })}`;
    }

    const secondPhrase =
        second === 0
            ? undefined
            : describeUnit({ values: seconds, size: 60, unit: "second" });
    const minutePhrase = describeUnit({
        values: minutes,
        size: 60,
        unit: "minute",
        insideStep: secondPhrase?.startsWith("every"),
    });
    let text =
        secondPhrase === undefined
            ? minutePhrase
            : secondPhrase.startsWith("every") && minutes.length === 60
              ? secondPhrase
              : `${secondPhrase} of ${minutePhrase}`;
    if (hours.length < 24) {
        const hourPhrase = describeUnit({
            values: hours,
            size: 24,
            unit: "hour",
            insideStep: minutePhrase.startsWith("every"),
        });
        text += `${hourPhrase.startsWith("every") ? " of" : " past"} ${hourPhrase}`;
    } else if (minutes.length < 60 && !minutePhrase.startsWith("every")) {
        text += " of every hour";
    }

    return text.startsWith("every") ? `E${text.slice(1)}` : `At ${text}`;
}

/** @returns `09:05 AM` or `09:05`, with the seconds only when they are not zero. */
function formatClock({
    hour,
    minute,
    second,
    hourCycle,
}: {
    hour: number;
    minute: number;
    second: number;
    hourCycle: "h12" | "h23";
}): string {
    const hour12 = hourCycle === "h12";
    const shownHour = hour12 ? hour % 12 || 12 : hour;
    const time = [shownHour, minute, ...(second === 0 ? [] : [second])]
        .map(padTwoDigits)
        .join(":");

    return hour12 ? `${time} ${hour < 12 ? "AM" : "PM"}` : time;
}

/**
 * @returns `every minute`, `every 15 minutes` for values spaced evenly from
 * zero, `minute 05`, or `minutes 00, 10 and 15`. With `insideStep`, evenly
 * spaced values are listed too, because `every 30 minutes of every
 * 12 hours` reads as all day and not as two hours of it.
 */
function describeUnit({
    values,
    size,
    unit,
    insideStep = false,
}: {
    values: readonly number[];
    size: number;
    unit: string;
    insideStep?: boolean | undefined;
}): string {
    if (values.length === size) return `every ${unit}`;

    const step = values[1] ?? 0;
    if (
        !insideStep &&
        values.length > 1 &&
        size % step === 0 &&
        values.length === size / step &&
        values.every((value, index) => value === index * step)
    ) {
        return `every ${step} ${unit}s`;
    }

    return `${unit}${values.length > 1 ? "s" : ""} ${describeNumberRuns({
        values,
        label: padTwoDigits,
    })}`;
}

/**
 * @returns The day clause, or an empty string when the schedule is every day.
 * A schedule that restricts both the day of the month and the day of the week
 * fires when either matches, which the text writes as `or`, or only when both
 * do, which it writes as `only when also`.
 */
function describeDays(schedule: CronScheduleType): string {
    const weekdayLabel = (day: number): string =>
        longWeekdayNames[(day + 6) % 7] as string;
    const monthItems = [
        ...(schedule.daysOfMonth === "any"
            ? []
            : [
                  `the ${describeNumberRuns({ values: schedule.daysOfMonth, label: formatOrdinal })}`,
              ]),
        ...(schedule.lastDayOffsets ?? []).map(
            (offset) => `the ${formatOrdinal(-1 - offset)} day of the month`,
        ),
        ...(schedule.lastWeekdayOfMonth
            ? ["the last weekday of the month"]
            : []),
        ...(schedule.nearestWeekdayToDay === undefined
            ? []
            : [
                  `the weekday nearest day ${schedule.nearestWeekdayToDay} of the month`,
              ]),
    ];
    const weekItems = [
        ...(schedule.daysOfWeek === "any"
            ? []
            : [
                  describeNumberRuns({
                      values: schedule.daysOfWeek,
                      label: weekdayLabel,
                  }),
              ]),
        ...[
            ...(schedule.nthWeekdayOfMonth ?? []),
            ...(schedule.lastWeekdayOfWeekInMonth ?? []).map((dayOfWeek) => ({
                dayOfWeek,
                occurrence: -1,
            })),
        ].map(
            (item) =>
                `the ${formatOrdinal(item.occurrence)} ${weekdayLabel(item.dayOfWeek)} of the month`,
        ),
    ];
    if (
        monthItems.length === 0 &&
        weekItems.length === 1 &&
        schedule.daysOfWeek !== "any"
    ) {
        return weekItems[0] as string;
    }

    const both = schedule.matchesBothDayFields && monthItems.length > 0;

    return [monthItems, weekItems]
        .filter((items) => items.length > 0)
        .map((items) => joinWithAnd(items.map((item) => `on ${item}`)))
        .join(both ? ", only when also " : " or ");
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
    const [span = "", stepText, ...extra] = piece.split("/");
    if (span.length === 0 || extra.length > 0) return undefined;
    if (stepText !== undefined && !/^\d+$/.test(stepText)) return undefined;

    const step = stepText === undefined ? 1 : Number(stepText);
    if (step < 1) return undefined;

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
        let parsedEnd =
            bounds.length === 2
                ? namedNumber({
                      text: bounds[1] as string,
                      minimum,
                      maximum,
                      names,
                  })
                : stepText === undefined
                  ? parsedStart
                  : maximum;
        // Sunday closes a week too, so `fri-sun` is `5-7`.
        if (
            names === weekdayNames &&
            bounds[1]?.toLowerCase() === "sun" &&
            parsedStart !== undefined &&
            parsedStart > 0
        ) {
            parsedEnd = 7;
        }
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

/** @returns The last day of the month that is Monday through Friday. */
function lastWeekday({ year, month }: { year: number; month: number }): number {
    const length = daysInGregorianMonth({ year, month });
    const weekday = isoWeekdayNumber({ year, month, day: length });
    if (weekday === 6) return length - 1;
    if (weekday === 7) return length - 2;

    return length;
}

/**
 * @returns The nearest weekday, or `undefined` when the month has no day `n`.
 */
function nearestWeekday({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): number | undefined {
    const length = daysInGregorianMonth({ year, month });
    if (day > length) return undefined;

    const weekday = isoWeekdayNumber({ year, month, day });
    if (weekday === 6) return day === 1 ? 3 : day - 1;
    if (weekday === 7) return day === length ? day - 2 : day + 1;

    return day;
}

/** @returns The cron weekday, with Sunday kept as 0 or 7, or `undefined`. */
function namedWeekday(text: string): number | undefined {
    return namedNumber({ text, minimum: 0, maximum: 7, names: weekdayNames });
}

/** Whether the day fields of the schedule keep a day. */
function dayMatches({
    schedule,
    parts,
}: {
    schedule: CronScheduleType;
    parts: { year: number; month: number; day: number; weekday: number };
}): boolean {
    const dayOfMonthRestricted = isDayOfMonthRestricted(schedule);
    const dayOfWeekRestricted = isDayOfWeekRestricted(schedule);

    if (schedule.matchesBothDayFields) {
        return (
            (!dayOfMonthRestricted ||
                dayOfMonthMatchesSchedule({ schedule, parts })) &&
            (!dayOfWeekRestricted ||
                dayOfWeekMatchesSchedule({ schedule, parts }))
        );
    }

    return (
        (!dayOfMonthRestricted && !dayOfWeekRestricted) ||
        (dayOfMonthRestricted &&
            dayOfMonthMatchesSchedule({ schedule, parts })) ||
        (dayOfWeekRestricted && dayOfWeekMatchesSchedule({ schedule, parts }))
    );
}

/** Whether the day-of-month field is not `*`. */
function isDayOfMonthRestricted(schedule: CronScheduleType): boolean {
    return (
        schedule.daysOfMonth !== "any" ||
        (schedule.lastDayOffsets?.length ?? 0) > 0 ||
        schedule.nearestWeekdayToDay !== undefined ||
        schedule.lastWeekdayOfMonth
    );
}

/** Whether the day-of-week field is not `*`. */
function isDayOfWeekRestricted(schedule: CronScheduleType): boolean {
    return (
        schedule.daysOfWeek !== "any" ||
        (schedule.nthWeekdayOfMonth?.length ?? 0) > 0 ||
        (schedule.lastWeekdayOfWeekInMonth?.length ?? 0) > 0
    );
}

/** Whether the day-of-month field, with its `L` and `W` forms, names the day. */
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

    const length = daysInGregorianMonth(parts);
    if (
        schedule.lastDayOffsets?.some((offset) => parts.day === length - offset)
    ) {
        return true;
    }

    if (schedule.lastWeekdayOfMonth && parts.day === lastWeekday(parts)) {
        return true;
    }

    if (schedule.nearestWeekdayToDay !== undefined) {
        return (
            parts.day ===
            nearestWeekday({
                ...parts,
                day: schedule.nearestWeekdayToDay,
            })
        );
    }

    return false;
}

/** Whether the day-of-week field, with its `#` and `L` forms, names the day. */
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
        return parts.day + 7 > daysInGregorianMonth(parts);
    }

    return false;
}

/**
 * Converts one candidate wall time to an instant.
 *
 * A repeated wall time resolves to its earlier instant.
 *
 * @returns `undefined` when a zone transition skips or shifts the wall time,
 * and negative infinity for an instant below the range of `Date`.
 */
function readScheduledInstant({
    parts,
    timeZone,
}: {
    parts: DatePartsType;
    timeZone: string;
}): number | undefined {
    const instant = instantFromWallTime({
        parts: { ...parts, millisecond: 0 },
        timeZone,
        disambiguation: "earlier",
    });

    // Only times before the end of the search are read, so a time outside the
    // range of `Date` is below it.
    if (instant === undefined) return undefined;
    if (dateFromInstant(instant) === undefined) return Number.NEGATIVE_INFINITY;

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

/**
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
    if (nameIndex < 0 && !/^\d+$/.test(text)) return undefined;

    const value =
        nameIndex >= 0 ? nameIndex + (minimum === 0 ? 0 : 1) : Number(text);
    if (value < minimum || value > maximum) return undefined;

    return value;
}

/**
 * The instant of a wall time later in the same day.
 *
 * A repeated wall time has two instants. The earlier one is used unless it
 * is before `epochMilliseconds`, which happens when the search is already
 * inside the later repeat. A skipped wall time is where its gap ends.
 */
function wallInstantNotBefore({
    parts,
    timeZone,
    epochMilliseconds,
}: {
    parts: GregorianPartsType;
    timeZone: string;
    epochMilliseconds: number;
}): number {
    const first = firstInstantAtWallTime({ parts, timeZone });
    if (first >= epochMilliseconds) return first;

    const { matches } = findWallTimeInstants({ parts, timeZone });

    return matches[matches.length - 1] ?? epochMilliseconds;
}
