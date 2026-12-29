import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import type { DisambiguationType } from "../types/options.type.js";
import type { DatePartsType } from "../types/time.type.js";
import {
    isoWeekdayNumber,
    readUtcParts,
    utcEpochMilliseconds,
} from "./gregorian.util.js";
import type { GregorianPartsType } from "./gregorian.util.js";

/**
 * One formatter per time zone, created on first use.
 *
 * Building a `DateTimeFormat` costs far more than reading one, and a call
 * resolves the same zone many times. The map stays empty until a function
 * asks for a zone.
 */
const dateTimeFormatCache = /* @__PURE__ */ new Map<
    string,
    Intl.DateTimeFormat
>();

/** Whether each IANA name the runtime resolves is UTC itself, such as `Etc/UTC`. */
const utcZoneCache = /* @__PURE__ */ new Map<string, boolean>();

/**
 * Entries each zone cache keeps. A zone name may be written in any letter
 * case, so the names a caller sends are not a closed set.
 */
export const maximumZoneCacheSize = 500;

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
const probeDistances: readonly number[] = /* @__PURE__ */ (() => [
    -MILLISECONDS_PER_DAY,
    0,
    MILLISECONDS_PER_DAY,
])();

/**
 * The zone a function should use.
 *
 * An omitted zone is the system zone, read on this call. A provided zone
 * must be an IANA name or a fixed offset.
 *
 * @returns The zone, or `undefined` when `timeZone` is not usable.
 */
export function resolveTimeZone({
    timeZone,
}: {
    timeZone: string | undefined;
}): string | undefined {
    if (timeZone === undefined) return readSystemTimeZone();

    return readTimeZoneName({ timeZone });
}

/**
 * Whether a `timeZone` option can be used: it is left out, or it names a zone.
 *
 * For a function that needs the zone only to read date-only strings. The
 * system zone is not read, so comparing two instants stays cheap.
 */
export function isUsableTimeZoneOption(timeZone: string | undefined): boolean {
    return timeZone === undefined || isAcceptedTimeZone(timeZone);
}

/**
 * Wall-clock fields of an instant in a zone.
 */
export function readDateParts({
    epochMilliseconds,
    timeZone,
}: {
    epochMilliseconds: number;
    timeZone: string;
}): DatePartsType {
    const offset = offsetMillisecondsAt({ epochMilliseconds, timeZone });
    const wallClock = readUtcParts(epochMilliseconds + offset);

    return {
        ...wallClock,
        weekday: isoWeekdayNumber(wallClock),
        offsetMinutes: offset / millisecondsPerMinute,
    };
}

/**
 * The instant for a wall-clock time in a zone.
 *
 * A fixed offset has one instant. An IANA zone can skip a time or repeat
 * it; `disambiguation` chooses which instant, or rejects both.
 *
 * @returns The instant, which can lie outside the range a `Date` can store, or `undefined` when `disambiguation` is `"reject"` and the time is skipped or repeated.
 */
export function instantFromWallTime({
    parts,
    timeZone,
    disambiguation,
}: {
    parts: GregorianPartsType;
    timeZone: string;
    disambiguation: DisambiguationType;
}): number | undefined {
    const { matches, candidates } = findWallTimeInstants({ parts, timeZone });
    const isRepeated = matches.length > 1;
    if (disambiguation === "reject" && matches.length !== 1) {
        return undefined;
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
 * @returns The matches, oldest first: one, two for a repeated time, or none for a skipped time. `candidates` reads the same wall time with each offset in force around it.
 */
export function findWallTimeInstants({
    parts,
    timeZone,
}: {
    parts: GregorianPartsType;
    timeZone: string;
}): { matches: number[]; candidates: number[] } {
    const wallAsUtc = utcEpochMilliseconds(parts);
    const offsets = new Set(
        probeDistances.map((distance) =>
            offsetMillisecondsAt({
                epochMilliseconds: wallAsUtc + distance,
                timeZone,
            }),
        ),
    );
    const candidates = [...offsets]
        .map((offset) => wallAsUtc - offset)
        .sort((first, second) => first - second);
    const matches = candidates.filter(
        (instant) =>
            instant +
                offsetMillisecondsAt({
                    epochMilliseconds: instant,
                    timeZone,
                }) ===
            wallAsUtc,
    );

    return { matches, candidates };
}

/** The system's IANA time zone, read on this call. */
function readSystemTimeZone(): string {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * A usable time zone name.
 *
 * @returns The same string when it is a usable zone, or `undefined` when it is not.
 */
export function readTimeZoneName({
    timeZone,
}: {
    timeZone: string;
}): string | undefined {
    if (!isAcceptedTimeZone(timeZone)) return undefined;

    return timeZone;
}

/**
 * The zone's offset from UTC in milliseconds.
 *
 * Outside the range a `Date` can store, the offset at the nearest end of the
 * range is used, so calendar arithmetic can pass the end and come back.
 *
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
    if (isUtcZone(timeZone)) return 0;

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

    return utcEpochMilliseconds(wallClock) - instant;
}

/** Whether an IANA name is UTC itself, which has no offset to read. */
function isUtcZone(timeZone: string): boolean {
    let isUtc = utcZoneCache.get(timeZone);
    if (isUtc === undefined) {
        const formatter = formatterFor(timeZone);
        isUtc = formatter?.resolvedOptions().timeZone === "UTC";
        if (utcZoneCache.size >= maximumZoneCacheSize) utcZoneCache.clear();
        utcZoneCache.set(timeZone, isUtc);
    }

    return isUtc;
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

    return formatterFor(timeZone) !== undefined;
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

    return groups.sign === "-" && magnitude > 0 ? -magnitude : magnitude;
}

/**
 * @returns Wall-clock fields. A year shown with era `BC` is converted to the astronomical year.
 */
function readIntlWallClock({
    epochMilliseconds,
    timeZone,
}: {
    epochMilliseconds: number;
    timeZone: string;
}): GregorianPartsType {
    // Every zone name is checked before it reaches here.
    const formatter = formatterFor(timeZone) as Intl.DateTimeFormat;

    const partValues = new Map<string, string>();
    for (const part of formatter.formatToParts(epochMilliseconds)) {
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

/**
 * @returns The formatter, or `undefined` when `Intl` rejects the zone.
 */
function formatterFor(timeZone: string): Intl.DateTimeFormat | undefined {
    const cached = dateTimeFormatCache.get(timeZone);
    if (cached !== undefined) return cached;

    let formatter: Intl.DateTimeFormat;
    try {
        formatter = new Intl.DateTimeFormat("en-US", {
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
    } catch {
        return undefined;
    }

    if (dateTimeFormatCache.size >= maximumZoneCacheSize) {
        dateTimeFormatCache.clear();
    }

    dateTimeFormatCache.set(timeZone, formatter);

    return formatter;
}
