import type { DurationType } from "../types/duration.type.js";
import { millisecondsToDuration } from "../milliseconds-to-duration/milliseconds-to-duration.js";
import {
    durationFieldNames,
    fixedLengthMilliseconds,
    isDurationValue,
    isNegativeDuration,
} from "./duration.util.js";
import type { DurationFieldNameType } from "./duration.util.js";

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
    mos: "months",
    mth: "months",
    mths: "months",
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
    /^(?<negative>-)?(?:(?<hours>\d+):(?=[0-5]?\d:))?(?<minutes>\d{1,2}):(?<seconds>[0-5]?\d(?:\.\d+)?)$/;

/**
 * One number and its unit, as `1.5 hours` or `1,500 ms`. A later piece may
 * follow a comma or `and`, and repeat the sign of a negative duration.
 */
const pieceExpression =
    /\s*(?<joiner>,\s*(?:and\s+)?|and\s+)?(?<sign>-)?(?<number>\.\d+|[1-9]\d{0,2}(?:,\d{3}(?!\d))+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(?<unit>[a-z]+)/giy;

const isoExpression =
    /^(?<negative>-)?P(?:(?<years>\d+(?:[.,]\d+)?)Y)?(?:(?<months>\d+(?:[.,]\d+)?)M)?(?:(?<weeks>\d+(?:[.,]\d+)?)W)?(?:(?<days>\d+(?:[.,]\d+)?)D)?(?:T(?:(?<hours>\d+(?:[.,]\d+)?)H)?(?:(?<minutes>\d+(?:[.,]\d+)?)M)?(?:(?<seconds>\d+(?:[.,]\d+)?)S)?)?$/;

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
 * @returns The duration, or `undefined` when any text is not part of a number and a unit.
 */
function durationFromWords({
    body,
    sign,
}: {
    body: string;
    sign: number;
}): DurationType | undefined {
    const duration: DurationType = {};
    let end = 0;
    for (const match of body.matchAll(pieceExpression)) {
        const groups = match.groups as Record<string, string | undefined>;
        const field = unitAliases[(groups.unit as string).toLowerCase()];
        const isFirst = end === 0;
        if (
            field === undefined ||
            (isFirst && groups.joiner !== undefined) ||
            (groups.sign !== undefined && (isFirst || sign === 1))
        ) {
            return undefined;
        }

        const amount = Number((groups.number as string).replaceAll(",", ""));
        duration[field] = (duration[field] ?? 0) + sign * amount + 0;
        end = match.index + match[0].length;
    }

    return end > 0 && end === body.length ? duration : undefined;
}

/**
 * Parses an ISO 8601 duration.
 *
 * A fraction is written with a dot or a comma. It is accepted only on the
 * last component, and only on hours, minutes, or seconds. `P`, `PT`, and a
 * `T` with nothing after it do not match.
 *
 * @returns The duration, or `undefined` when the text does not match.
 */
export function parseIsoDurationText(value: string): DurationType | undefined {
    const groups = isoExpression.exec(value)?.groups;
    if (groups === undefined) return undefined;

    const sign = groups.negative === undefined ? 1 : -1;
    const present = durationFieldNames.filter(
        (name) => groups[name] !== undefined,
    );
    const hasTime = present.some((name) => timeFieldNames.includes(name));
    if (present.length === 0 || value.includes("T") !== hasTime) {
        return undefined;
    }

    // A later zero would hide this from `isDurationValue`, as in `PT1.5H0M`.
    if (
        present.slice(0, -1).some((name) => /[.,]/.test(groups[name] as string))
    ) {
        return undefined;
    }

    const duration: DurationType = {};
    for (const name of present) {
        const text = groups[name] as string;
        duration[name] = sign * Number(text.replace(",", ".")) + 0;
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
export function formatIsoDurationText(
    duration: DurationType,
): string | undefined {
    const sign = isNegativeDuration(duration) ? "-" : "";
    const text = (value: number | undefined, suffix: string): string => {
        const magnitude = Math.abs(value ?? 0);

        return magnitude === 0 ? "" : `${plainNumber(magnitude)}${suffix}`;
    };
    const seconds = Math.abs(duration.seconds ?? 0);
    const milliseconds = Math.abs(duration.milliseconds ?? 0);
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
 * Writes a duration as `HH:mm:ss`.
 *
 * A fraction of a millisecond is rounded.
 *
 * @returns The clock text, or `undefined` when the length is too large to count in milliseconds. A negative duration has a leading `-`.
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
}): string | undefined {
    const milliseconds =
        typeof duration === "number"
            ? duration
            : fixedLengthMilliseconds(duration);
    const absoluteMilliseconds = Math.round(Math.abs(milliseconds));
    if (!Number.isSafeInteger(absoluteMilliseconds)) return undefined;

    const hours = Math.floor(absoluteMilliseconds / 3_600_000);
    const minutes = Math.floor((absoluteMilliseconds % 3_600_000) / 60_000);
    const seconds = Math.floor((absoluteMilliseconds % 60_000) / 1_000);
    const remainder = absoluteMilliseconds % 1_000;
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
    // A length that reads as zero has no sign.
    const isZero =
        absoluteMilliseconds === 0 ||
        (absoluteMilliseconds < 1_000 && fraction === "");
    const sign = milliseconds < 0 && !isZero ? "-" : "";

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

        parts.push(`${plainDecimal(fieldValue)}${compactSymbols[fieldName]}`);
        if (parts.length === maximumUnitCount) {
            break;
        }
    }

    if (parts.length === 0) return "0s";

    return parts.join(separator);
}

/** Splits a length into days and clock fields, without binary noise. */
function millisecondsToRoughDuration(milliseconds: number): DurationType {
    // Only a length split into larger units gains noise from the subtraction.
    if (Math.abs(milliseconds) < 1_000) return { milliseconds };

    const duration = millisecondsToDuration(toMicrosecond(milliseconds)) ?? {};
    if (duration.milliseconds !== undefined) {
        duration.milliseconds = toMicrosecond(duration.milliseconds);
    }

    return duration;
}

/**
 * A finite number in plain decimal digits, never with an exponent, so a
 * tiny or a huge field reads as `0.0000001` or `1` followed by zeros.
 */
function plainDecimal(value: number): string {
    const text = String(value);
    if (!text.includes("e")) return text;

    // `String` writes an exponent only from 1e21 up and from 1e-7 down.
    const [mantissa = "", exponent = ""] = text.split("e");
    const sign = mantissa.startsWith("-") ? "-" : "";
    const unsigned = mantissa.replace("-", "");
    const digits = unsigned.replace(".", "");
    const whole = (unsigned.split(".")[0] as string).length;
    const shift = whole + Number(exponent);
    if (shift <= 0) return `${sign}0.${"0".repeat(-shift)}${digits}`;

    return `${sign}${digits}${"0".repeat(shift - digits.length)}`;
}

/**
 * Rounds off the binary noise of a fractional millisecond count. A count too
 * large to hold a fraction stays as it is.
 */
function toMicrosecond(milliseconds: number): number {
    return Math.abs(milliseconds) < Number.MAX_SAFE_INTEGER
        ? (Math.sign(milliseconds) *
              Math.round(Math.abs(milliseconds) * 1_000)) /
              1_000
        : milliseconds;
}
