import type { DurationType } from "../types/duration.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import {
    durationFieldNames,
    isDurationValue,
    type DurationFieldNameType,
} from "./duration.util.js";

const unitAliases: Readonly<Record<string, DurationFieldNameType>> = {
    ms: "milliseconds",
    msec: "milliseconds",
    msecs: "milliseconds",
    millisecond: "milliseconds",
    milliseconds: "milliseconds",
    s: "seconds",
    sec: "seconds",
    secs: "seconds",
    second: "seconds",
    seconds: "seconds",
    m: "minutes",
    min: "minutes",
    mins: "minutes",
    minute: "minutes",
    minutes: "minutes",
    h: "hours",
    hr: "hours",
    hrs: "hours",
    hour: "hours",
    hours: "hours",
    d: "days",
    day: "days",
    days: "days",
    w: "weeks",
    wk: "weeks",
    wks: "weeks",
    week: "weeks",
    weeks: "weeks",
    mo: "months",
    month: "months",
    months: "months",
    y: "years",
    yr: "years",
    yrs: "years",
    year: "years",
    years: "years",
};

const compactSymbols: Readonly<Record<DurationFieldNameType, string>> = {
    years: "y",
    months: "mo",
    weeks: "w",
    days: "d",
    hours: "h",
    minutes: "m",
    seconds: "s",
    milliseconds: "ms",
};

const timeFieldNames: readonly DurationFieldNameType[] = [
    "hours",
    "minutes",
    "seconds",
];

const clockExpression =
    /^(?<negative>-)?(?:(?<hours>\d+):)?(?<minutes>\d{1,2}):(?<seconds>\d{1,2}(?:\.\d+)?)$/;

const ISOExpression =
    /^(?<negative>-)?P(?:(?<years>\d+(?:\.\d+)?)Y)?(?:(?<months>\d+(?:\.\d+)?)M)?(?:(?<weeks>\d+(?:\.\d+)?)W)?(?:(?<days>\d+(?:\.\d+)?)D)?(?:T(?:(?<hours>\d+(?:\.\d+)?)H)?(?:(?<minutes>\d+(?:\.\d+)?)M)?(?:(?<seconds>\d+(?:\.\d+)?)S)?)?$/;

/**
 * Parses English duration text such as `1h 30m` or `1:30:00`.
 *
 * @returns The duration, or `undefined` when the text does not match.
 */
export function parseDurationWords(value: string): DurationType | undefined {
    const trimmed = value.trim();
    if (trimmed.length === 0) return undefined;

    const clock = clockExpression.exec(trimmed);
    if (clock?.groups !== undefined) {
        const sign = clock.groups.negative === undefined ? 1 : -1;
        const duration: DurationType = {};
        if (clock.groups.hours !== undefined) {
            duration.hours = sign * Number(clock.groups.hours) + 0;
        }
        duration.minutes = sign * Number(clock.groups.minutes) + 0;
        duration.seconds = sign * Number(clock.groups.seconds) + 0;

        return duration;
    }

    let sign = 1;
    let body = trimmed;
    if (body.startsWith("-")) {
        sign = -1;
        body = body.slice(1).trim();
    }

    return durationFromWords({ body, sign });
}

/**
 * Reads `1h 30m` or `1.5 hours` from left to right.
 *
 * A character that is not part of a number and a unit makes the text invalid.
 * The scan does not retry earlier splits, so a long digit string stays linear.
 *
 * @param body - The unsigned duration text.
 * @param sign - `1` or `-1`.
 * @returns The duration, or `undefined` when a token is missing.
 */
function durationFromWords({
    body,
    sign,
}: {
    body: string;
    sign: number;
}): DurationType | undefined {
    const duration: DurationType = {};
    let index = 0;
    let foundPiece = false;
    while (index < body.length) {
        index = skipSpaces({ text: body, start: index });
        const number = readDurationNumber({ text: body, start: index });
        if (number === undefined) return undefined;

        index = skipSpaces({ text: body, start: number.end });
        const unitEnd = readLetters({ text: body, start: index });
        if (unitEnd === index) return undefined;

        const field = unitAliases[body.slice(index, unitEnd).toLowerCase()];
        if (field === undefined) return undefined;

        duration[field] = (duration[field] ?? 0) + sign * number.value + 0;
        index = unitEnd;
        foundPiece = true;
    }

    if (!foundPiece) return undefined;

    return duration;
}

function readDurationNumber({
    text,
    start,
}: {
    text: string;
    start: number;
}): { value: number; end: number } | undefined {
    let index = start;
    if (text[index] === ".") {
        index += 1;
        const fractionEnd = readDigits({ text, start: index });
        if (fractionEnd === index) return undefined;

        return {
            value: Number(text.slice(start, fractionEnd)),
            end: fractionEnd,
        };
    }

    const wholeEnd = readDigits({ text, start: index });
    if (wholeEnd === index) return undefined;

    index = wholeEnd;
    if (text[index] === ".") {
        const fractionEnd = readDigits({ text, start: index + 1 });
        if (fractionEnd > index + 1) {
            index = fractionEnd;
        }
    }

    return { value: Number(text.slice(start, index)), end: index };
}

/** @returns The index after the digits. */
function readDigits({ text, start }: { text: string; start: number }): number {
    let index = start;
    while (index < text.length && isAsciiDigit(text[index] as string)) {
        index += 1;
    }

    return index;
}

function readLetters({ text, start }: { text: string; start: number }): number {
    let index = start;
    while (index < text.length && isAsciiLetter(text[index] as string)) {
        index += 1;
    }

    return index;
}

function skipSpaces({ text, start }: { text: string; start: number }): number {
    let index = start;
    while (index < text.length && isDurationSpace(text[index] as string)) {
        index += 1;
    }

    return index;
}

/** @returns Whether it is `0` through `9`. */
function isAsciiDigit(character: string): boolean {
    return character >= "0" && character <= "9";
}

function isAsciiLetter(character: string): boolean {
    return (
        (character >= "a" && character <= "z") ||
        (character >= "A" && character <= "Z")
    );
}

function isDurationSpace(character: string): boolean {
    return character.trim() === "";
}

/**
 * Parses an ISO 8601 duration.
 *
 * A fraction is accepted only on the last component, and only on hours,
 * minutes, or seconds. `P`, `PT`, and a `T` with nothing after it do not
 * match.
 *
 * @returns The duration, or `undefined` when the text does not match.
 */
export function parseISODurationText(value: string): DurationType | undefined {
    const groups = ISOExpression.exec(value)?.groups;
    if (groups === undefined) return undefined;

    const sign = groups.negative === undefined ? 1 : -1;
    const fields: Array<[DurationFieldNameType, string | undefined]> = [
        ["years", groups.years],
        ["months", groups.months],
        ["weeks", groups.weeks],
        ["days", groups.days],
        ["hours", groups.hours],
        ["minutes", groups.minutes],
        ["seconds", groups.seconds],
    ];
    const present = fields.filter((entry) => entry[1] !== undefined);
    const hasTime = present.some(([name]) => timeFieldNames.includes(name));
    if (present.length === 0 || value.includes("T") !== hasTime) {
        return undefined;
    }

    const duration: DurationType = {};
    for (const [fieldName, text] of present) {
        duration[fieldName] = sign * Number(text) + 0;
    }

    return isDurationValue(duration) ? duration : undefined;
}

/**
 * Writes a duration as an ISO 8601 duration.
 *
 * A zero duration is `PT0S`. Milliseconds are written as a fraction of the
 * seconds.
 *
 * @returns The text, or `undefined` when ISO 8601 has no text for it, such as a field too large to write without an exponent.
 */
export function formatISODurationText(
    duration: DurationType,
): string | undefined {
    const sign = durationFieldNames.some(
        (fieldName) => (duration[fieldName] ?? 0) < 0,
    )
        ? "-"
        : "";
    const text = (value: number | undefined, suffix: string): string => {
        const magnitude = Math.abs(value ?? 0);

        return magnitude === 0 ? "" : `${plainNumber(magnitude)}${suffix}`;
    };
    const seconds = absolute(duration.seconds);
    const milliseconds = absolute(duration.milliseconds);
    const secondsText =
        milliseconds === 0
            ? text(seconds, "S")
            : `${plainNumber(Number((seconds + milliseconds / 1_000).toPrecision(15)))}S`;
    const date = `${text(duration.years, "Y")}${text(duration.months, "M")}${text(duration.weeks, "W")}${text(duration.days, "D")}`;
    const time = `${text(duration.hours, "H")}${text(duration.minutes, "M")}${secondsText}`;
    if (`${date}${time}`.includes("e")) return undefined;
    if (date.length === 0 && time.length === 0) return "PT0S";

    return `${sign}P${date}${time.length === 0 ? "" : `T${time}`}`;
}

/** A positive number in plain decimal digits, never with an exponent. */
function plainNumber(value: number): string {
    const text = String(value);
    if (!text.includes("e")) return text;

    return value.toFixed(20).replace(/0+$/, "").replace(/\.$/, "");
}

/**
 * Writes a duration as `H:mm:ss`.
 *
 * @param alwaysShowHours - Whether a zero hour field is kept.
 * @returns The clock text. A negative duration has a leading `-`.
 */
export function formatClockText({
    duration,
    alwaysShowHours,
    showMilliseconds,
}: {
    duration: DurationType | number;
    alwaysShowHours: boolean;
    /** `"auto"` shows them only when the length is not a whole number of seconds. */
    showMilliseconds: boolean | "auto";
}): string {
    const milliseconds =
        typeof duration === "number"
            ? duration
            : clockOnlyMilliseconds(duration);
    const sign = milliseconds < 0 ? "-" : "";
    const absoluteMilliseconds = Math.abs(milliseconds);
    const hours = Math.floor(absoluteMilliseconds / 3_600_000);
    const minutes = Math.floor((absoluteMilliseconds % 3_600_000) / 60_000);
    const seconds = Math.floor((absoluteMilliseconds % 60_000) / 1_000);
    const remainder = Math.floor(absoluteMilliseconds % 1_000);
    const hourText =
        alwaysShowHours || hours > 0
            ? `${String(hours).padStart(2, "0")}:`
            : "";
    const body = `${hourText}${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    const fraction =
        showMilliseconds === true ||
        (showMilliseconds === "auto" && remainder !== 0)
            ? `.${String(remainder).padStart(3, "0")}`
            : "";

    return `${sign}${body}${fraction}`;
}

/** Writes the largest non-zero units with compact symbols. */
export function formatCompactText({
    duration,
    maximumUnitCount,
    separator,
}: {
    duration: DurationType | number;
    maximumUnitCount: number;
    separator: string;
}): string {
    const source =
        typeof duration === "number"
            ? millisecondsToRoughDuration(duration)
            : duration;
    const parts: string[] = [];
    for (const fieldName of durationFieldNames) {
        const fieldValue = source[fieldName];
        if (fieldValue === undefined || fieldValue === 0) {
            continue;
        }

        parts.push(`${String(fieldValue)}${compactSymbols[fieldName]}`);
        if (parts.length === maximumUnitCount) {
            break;
        }
    }

    if (parts.length === 0) return "0s";

    return parts.join(separator);
}

function absolute(value: number | undefined): number {
    return Math.abs(value ?? 0);
}

/**
 * @param duration - A duration. Calendar fields are treated as 7-day weeks and 24-hour days.
 */
function clockOnlyMilliseconds(duration: DurationType): number {
    return (
        (duration.weeks ?? 0) * 7 * MILLISECONDS_PER_DAY +
        (duration.days ?? 0) * MILLISECONDS_PER_DAY +
        (duration.hours ?? 0) * 3_600_000 +
        (duration.minutes ?? 0) * 60_000 +
        (duration.seconds ?? 0) * 1_000 +
        (duration.milliseconds ?? 0)
    );
}

/** @param milliseconds - A signed length. */
function millisecondsToRoughDuration(milliseconds: number): DurationType {
    const sign = milliseconds < 0 ? -1 : 1;
    let remaining = Math.abs(milliseconds);
    const days = Math.floor(remaining / MILLISECONDS_PER_DAY);
    remaining -= days * MILLISECONDS_PER_DAY;
    const hours = Math.floor(remaining / 3_600_000);
    remaining -= hours * 3_600_000;
    const minutes = Math.floor(remaining / 60_000);
    remaining -= minutes * 60_000;
    const seconds = Math.floor(remaining / 1_000);
    remaining -= seconds * 1_000;
    const duration: DurationType = {};
    if (days !== 0) {
        duration.days = sign * days;
    }

    if (hours !== 0) {
        duration.hours = sign * hours;
    }

    if (minutes !== 0) {
        duration.minutes = sign * minutes;
    }

    if (seconds !== 0) {
        duration.seconds = sign * seconds;
    }

    if (remaining !== 0) {
        duration.milliseconds = sign * remaining;
    }

    return duration;
}
