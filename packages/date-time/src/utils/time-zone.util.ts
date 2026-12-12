import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import type {
    DisambiguationType,
    OverflowType,
} from "../types/options.type.js";
import type { DatePartsType, WeekdayType } from "../types/time.type.js";
import { rangeError, typeError } from "./error.util.js";
import {
    ISOWeekdayNumber,
    readUTCParts,
    UTCEpochMilliseconds,
    type GregorianPartsType,
} from "./gregorian.util.js";

/**
 * One formatter per time zone, created on first use.
 *
 * Building a `DateTimeFormat` costs far more than reading one, and a call
 * resolves the same zone many times. The map stays empty until a function
 * asks for a zone.
 */
const dateTimeFormatCache = new Map<string, Intl.DateTimeFormat>();

/**
 * `+05:30`, `+0530`, and `+05`. Hours are two digits so `+5` does not match.
 */
const fixedOffsetExpression =
    /^(?<sign>[+-])(?<hours>\d{2})(?::(?<colonMinutes>\d{2})|(?<basicMinutes>\d{2}))?$/;

const millisecondsPerMinute = 60_000;

/** The last instant a `Date` can store. The first is its negative. */
export const maximumEpochMilliseconds = 8_640_000_000_000_000;

/**
 * Distances from a wall time, read as UTC, at which the zone's offset is read.
 *
 * No zone is more than a day from UTC, so a day on each side reaches past
 * every clock change that can skip or repeat the wall time. That includes
 * the changes of a whole day, such as Alaska in 1867 and Samoa in 2011.
 */
const probeDistances: readonly number[] = [
    -MILLISECONDS_PER_DAY,
    0,
    MILLISECONDS_PER_DAY,
];

/**
 * The zone a function should use.
 *
 * An omitted zone is the system zone, read on this call. A provided zone
 * must be an IANA name or a fixed offset.
 *
 * @param timeZone - The caller's option, or `undefined` for the system zone.
 * @param argumentName - The parameter name used when the zone is rejected.
 * @throws {@link TypeError} When `timeZone` is present and not a string.
 * @throws {@link RangeError} When `timeZone` is not a known zone or offset.
 */
export function resolveTimeZone({
    functionName,
    timeZone,
    argumentName = "timeZone",
}: {
    timeZone: string | undefined;
    argumentName?: string | undefined;
    functionName: string;
}): string {
    if (timeZone === undefined) return readSystemTimeZone();

    return assertTimeZoneName({ functionName, timeZone, argumentName });
}

/**
 * Checks the zone of a function that only needs one for date-only strings.
 *
 * The system zone is not read here, so comparing two instants stays cheap.
 *
 * @param timeZone - The caller's option.
 * @returns The same value.
 * @throws {@link TypeError} When `timeZone` is present and not a string.
 * @throws {@link RangeError} When `timeZone` is not a known zone or offset.
 */
export function assertOptionalTimeZone({
    functionName,
    timeZone,
}: {
    timeZone: string | undefined;
    functionName: string;
}): string | undefined {
    if (timeZone === undefined) return undefined;

    return assertTimeZoneName({ functionName, timeZone });
}

/**
 * Wall-clock fields of an instant in a zone.
 *
 * @param timeZone - An IANA name or a fixed offset, already checked.
 */
export function readDateParts({
    epochMilliseconds,
    timeZone,
}: {
    epochMilliseconds: number;
    timeZone: string;
}): DatePartsType {
    const offset = offsetMillisecondsAt({ epochMilliseconds, timeZone });
    const wallClock = readUTCParts(epochMilliseconds + offset);
    return {
        ...wallClock,
        weekday: ISOWeekdayNumber(wallClock),
        offsetMinutes: offset / millisecondsPerMinute,
    };
}

/**
 * The instant for a wall-clock time in a zone.
 *
 * A fixed offset has one instant. An IANA zone can skip a time or repeat
 * it; `disambiguation` chooses which instant, or rejects both.
 *
 * @param parts - Complete wall-clock fields. The day must exist.
 * @param timeZone - An IANA name or a fixed offset, already checked.
 * @returns The instant. It can lie outside the range a `Date` can store.
 * @throws {@link RangeError} When `disambiguation` is `"reject"` and the time is skipped or repeated.
 */
export function instantFromWallTime({
    parts,
    timeZone,
    disambiguation,
    functionName,
}: {
    functionName: string;
    parts: GregorianPartsType;
    timeZone: string;
    disambiguation: DisambiguationType;
}): number {
    const { matches, candidates } = findWallTimeInstants({ parts, timeZone });
    const isRepeated = matches.length > 1;
    if (disambiguation === "reject" && matches.length !== 1) {
        throw ambiguousTimeError({
            functionName,
            timeZone,
            parts,
            status: isRepeated ? "repeated" : "skipped",
        });
    }

    const instants = matches.length === 0 ? candidates : matches;
    const usesLater =
        disambiguation === "later" ||
        (disambiguation === "compatible" && !isRepeated);

    return instants[usesLater ? instants.length - 1 : 0] as number;
}

/**
 * Every instant that shows a wall time in a zone.
 *
 * @param parts - Complete wall-clock fields. The day must exist.
 * @param timeZone - An IANA name or a fixed offset, already checked.
 * @returns The matches, oldest first: one, two for a repeated time, or none for a skipped time. `candidates` reads the same wall time with each offset in force around it.
 */
export function findWallTimeInstants({
    parts,
    timeZone,
}: {
    parts: GregorianPartsType;
    timeZone: string;
}): { matches: number[]; candidates: number[] } {
    const wallAsUTC = UTCEpochMilliseconds({
        ...parts,
        monthIndex: parts.month - 1,
    });
    const offsets = new Set(
        probeDistances.map((distance) =>
            offsetMillisecondsAt({
                epochMilliseconds: wallAsUTC + distance,
                timeZone,
            }),
        ),
    );
    const candidates = [...offsets]
        .map((offset) => wallAsUTC - offset)
        .sort((first, second) => first - second);
    const matches = candidates.filter(
        (instant) =>
            instant +
                offsetMillisecondsAt({
                    epochMilliseconds: instant,
                    timeZone,
                }) ===
            wallAsUTC,
    );

    return { matches, candidates };
}

/**
 * @returns `"constrain"` when `value` is omitted.
 * @throws {@link RangeError} When `value` is not one of the two modes.
 */
export function resolveOverflow({
    value,
    functionName,
}: {
    value: OverflowType | undefined;
    functionName: string;
}): OverflowType {
    if (value === undefined) return "constrain";
    if (value !== "constrain" && value !== "reject") {
        throw rangeError({
            functionName,
            argumentName: "overflow",
            requirement: `"constrain" or "reject"`,
            value,
        });
    }

    return value;
}

/**
 * @returns `"compatible"` when `value` is omitted.
 * @throws {@link TypeError} When `value` is not a string.
 * @throws {@link RangeError} When `value` is not one of the four modes.
 */
export function resolveDisambiguation({
    value,
    functionName,
    parameterPath = "disambiguation",
}: {
    value: DisambiguationType | undefined;
    functionName: string;
    parameterPath?: string | undefined;
}): DisambiguationType {
    if (value === undefined) return "compatible";
    if (typeof value !== "string") {
        throw typeError({
            functionName,

            argumentName: parameterPath,
            requirement: `"compatible", "earlier", "later", or "reject"`,
            value,
        });
    }

    if (
        value !== "compatible" &&
        value !== "earlier" &&
        value !== "later" &&
        value !== "reject"
    ) {
        throw rangeError({
            functionName,

            argumentName: parameterPath,
            requirement: `"compatible", "earlier", "later", or "reject"`,
            value,
        });
    }

    return value;
}

/**
 * Guards a weekday number used as a week start.
 *
 * @returns `1` when the option is omitted.
 * @throws {@link TypeError} When the value is not a number.
 * @throws {@link RangeError} When the value is not an ISO weekday.
 */
export function resolveWeekStartsOn({
    weekStartsOn,
    functionName,
    parameterPath = "weekStartsOn",
}: {
    weekStartsOn: WeekdayType | undefined;
    functionName: string;
    parameterPath?: string | undefined;
}): WeekdayType {
    if (weekStartsOn === undefined) return 1;
    if (typeof weekStartsOn !== "number") {
        throw typeError({
            functionName,

            argumentName: parameterPath,
            requirement: "an ISO weekday from 1 to 7",
            value: weekStartsOn,
        });
    }

    if (
        !Number.isInteger(weekStartsOn) ||
        weekStartsOn < 1 ||
        weekStartsOn > 7
    ) {
        throw rangeError({
            functionName,

            argumentName: parameterPath,
            requirement: "an ISO weekday from 1 to 7",
            value: weekStartsOn,
        });
    }

    return weekStartsOn;
}

/** The system's IANA time zone, read on this call. */
export function readSystemTimeZone(): string {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * @param argumentName - The parameter name used in the error.
 * @returns The same string when it is a usable zone.
 * @throws {@link TypeError} When `timeZone` is not a string.
 * @throws {@link RangeError} When `timeZone` is not a known zone or offset.
 */
export function assertTimeZoneName({
    functionName,
    timeZone,
    argumentName = "timeZone",
}: {
    timeZone: unknown;
    argumentName?: string | undefined;
    functionName: string;
}): string {
    if (typeof timeZone !== "string") {
        throw typeError({
            functionName,

            argumentName,
            requirement: "an IANA time zone or ±HH:mm offset",
            value: timeZone,
        });
    }

    if (!isAcceptedTimeZone(timeZone)) {
        throw rangeError({
            functionName,

            argumentName,
            requirement: "an IANA time zone or ±HH:mm offset",
            value: timeZone,
        });
    }

    return timeZone;
}

/**
 * The zone's offset from UTC in milliseconds.
 *
 * Outside the range a `Date` can store, the offset at the nearest end of the
 * range is used, so calendar arithmetic can pass the end and come back.
 *
 * @param timeZone - An IANA name or a fixed offset.
 * @returns The offset. A fraction of a minute is kept.
 */
export function offsetMillisecondsAt({
    epochMilliseconds,
    timeZone,
}: {
    epochMilliseconds: number;
    timeZone: string;
}): number {
    const fixedOffsetMinutes = parseFixedOffsetMinutes(timeZone);
    if (fixedOffsetMinutes !== undefined) {
        return fixedOffsetMinutes * millisecondsPerMinute;
    }

    if (Number.isNaN(epochMilliseconds)) return Number.NaN;

    const instant = Math.trunc(
        Math.max(
            -maximumEpochMilliseconds,
            Math.min(maximumEpochMilliseconds, epochMilliseconds),
        ),
    );
    const wallClock = readIntlWallClock({
        epochMilliseconds: instant,
        timeZone,
    });

    return (
        UTCEpochMilliseconds({
            ...wallClock,
            monthIndex: wallClock.month - 1,
        }) - instant
    );
}

/**
 * Whether `timeZone` is an IANA name or a fixed offset the runtime accepts.
 *
 * Fixed offsets are checked from their text. Every other string is offered
 * to `Intl`, which is what decides the IANA names on this runtime.
 */
export function isAcceptedTimeZone(timeZone: unknown): boolean {
    if (typeof timeZone !== "string" || timeZone.length === 0) return false;
    if (parseFixedOffsetMinutes(timeZone) !== undefined) return true;

    try {
        formatterFor(timeZone);
        return true;
    } catch {
        return false;
    }
}

/**
 * Offset of a fixed-offset string, in minutes.
 *
 * @returns The offset, or `undefined` when the text is not that shape or is out of range.
 */
export function parseFixedOffsetMinutes(timeZone: string): number | undefined {
    const groups = fixedOffsetExpression.exec(timeZone)?.groups;
    if (groups === undefined) return undefined;

    const hours = Number(groups.hours);
    const minuteText = groups.colonMinutes ?? groups.basicMinutes;
    const minutes = minuteText === undefined ? 0 : Number(minuteText);
    if (hours > 23 || minutes > 59) return undefined;

    const magnitude = hours * 60 + minutes;
    return groups.sign === "-" ? -magnitude : magnitude;
}

/**
 * @param timeZone - An IANA name `Intl` accepts.
 * @returns Wall-clock fields. A year shown with era `BC` is converted to the astronomical year.
 */
function readIntlWallClock({
    epochMilliseconds,
    timeZone,
}: {
    epochMilliseconds: number;
    timeZone: string;
}): GregorianPartsType {
    const partValues = new Map<string, string>();
    for (const part of formatterFor(timeZone).formatToParts(
        epochMilliseconds,
    )) {
        if (part.type !== "literal") {
            partValues.set(part.type, part.value);
        }
    }

    let year = Number(partValues.get("year"));
    const era = partValues.get("era");
    if (era === "BC" || era === "BCE") {
        year = 1 - year;
    }

    return {
        year,
        month: Number(partValues.get("month")),
        day: Number(partValues.get("day")),
        hour: Number(partValues.get("hour")),
        minute: Number(partValues.get("minute")),
        second: Number(partValues.get("second")),
        millisecond: Number(partValues.get("fractionalSecond")),
    };
}

/** @param parts - The wall time that could not be used as written. */
function ambiguousTimeError({
    timeZone,
    parts,
    status,
    functionName,
}: {
    functionName: string;
    timeZone: string;
    parts: GregorianPartsType;
    status: "skipped" | "repeated";
}): RangeError {
    const wallTime = `${String(parts.year)}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")} ${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
    return new RangeError(
        `${functionName}: expected "parts" not to be a ${status} time in ${JSON.stringify(timeZone)}, but received ${wallTime}.`,
    );
}

/**
 * @param timeZone - An IANA name.
 * @throws {@link RangeError} When `Intl` rejects the zone.
 */
function formatterFor(timeZone: string): Intl.DateTimeFormat {
    const cached = dateTimeFormatCache.get(timeZone);
    if (cached !== undefined) return cached;

    const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
        fractionalSecondDigits: 3,
        era: "short",
    });
    dateTimeFormatCache.set(timeZone, formatter);

    return formatter;
}
