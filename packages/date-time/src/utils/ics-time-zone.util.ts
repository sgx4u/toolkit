import {
    daysInGregorianMonth,
    isoWeekdayNumber,
    readUtcParts,
} from "./gregorian.util.js";
import { escapeIcsText, unescapeIcsText } from "./ics-text.util.js";
import type { IcsComponentType, IcsLineType } from "./ics-text.util.js";
import { formatIcsStamp, parseIcsStamp } from "./ics-date.util.js";
import { formatOffsetText, parseOffsetText } from "./offset-text.util.js";
import {
    adjacentOccurrence,
    occurrencesBetween,
    parseRecurrenceText,
    weekdayTokens,
} from "./recurrence.util.js";
import {
    isAcceptedTimeZone,
    maximumEpochMilliseconds,
    offsetMillisecondsAt,
} from "./time-zone.util.js";
import { transitionsBetween } from "./transition.util.js";
import { findWindowsTimeZone } from "./windows-time-zone.util.js";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";

const millisecondsPerMinute = 60_000;
const millisecondsPerWeek = 604_800_000;

/** The years a `VTIMEZONE` lists after the last event or the current year. */
const yearsAhead = 10;

/** The most years a zone that a file describes is compared with a named zone. */
const maximumComparedYears = 100;

/** The most rules of one `VTIMEZONE` that are followed, above what any real zone needs. */
const maximumZoneRules = 64;

/**
 * The most onsets of a yearly rule in the two years and a week from its start.
 * A rule with one a year has three there at most, and one with two a year has
 * at least four.
 */
const maximumOnsetsInTwoYears = 3;

/** The most onsets that are read from a rule with a `COUNT`. */
const maximumCountedOnsets = 1_000;

/** One offset change of a zone: its first moment in the wall time before it, and both offsets in minutes. */
type OnsetType = { wall: number; before: number; after: number };

/** A `STANDARD` or `DAYLIGHT` block that was read: the wall times it starts at, and both offsets in minutes. */
type ObservanceType = {
    onsets: number[];
    rule: RecurrenceRuleType | undefined;
    before: number;
    after: number;
};

/** A zone that a file describes. */
export type FileTimeZoneType = {
    /** Gives the offset in minutes, by the wall time. */
    offsetAt: (wall: number) => number;
    /** The changes of the offset in a year, oldest first. */
    changesIn: (year: number) => OnsetType[];
};

/**
 * Writes the `VTIMEZONE` of a zone, from before `from` until ten years after
 * `to`.
 *
 * Changes that fall on the same weekday of the month in every one of the last
 * ten years become a yearly rule without an end. The others are listed one by
 * one.
 */
export function formatIcsTimeZone({
    timeZone,
    from,
    to,
}: {
    timeZone: string;
    from: number;
    to: number;
}): string[] {
    const start = Date.UTC(readUtcParts(from).year - 1, 0, 1);
    const endYear = readUtcParts(to).year + yearsAhead;
    const onsets = transitionsBetween({
        start,
        end: Date.UTC(endYear + 1, 0, 1),
        timeZone,
    }).map(
        ({ instant, offsetMinutesBefore, offsetMinutesAfter }): OnsetType => ({
            wall:
                instant.getTime() + offsetMinutesBefore * millisecondsPerMinute,
            before: offsetMinutesBefore,
            after: offsetMinutesAfter,
        }),
    );
    const groups = new Map<string, OnsetType[]>();
    for (const onset of onsets) {
        const key = `${onset.before} ${onset.after}`;
        const group = groups.get(key);
        if (group === undefined) groups.set(key, [onset]);
        else group.push(onset);
    }

    // The offset in force before the first change is stated too, so that
    // every event has an observance at or before it.
    const offset =
        offsetMillisecondsAt({ epochMilliseconds: start, timeZone }) /
        millisecondsPerMinute;
    const blocks = [
        formatObservance({
            onsets: [
                {
                    wall: start + offset * millisecondsPerMinute,
                    before: offset,
                    after: offset,
                },
            ],
        }),
    ];
    for (const group of groups.values()) {
        const { rule, length } = findYearlyRule({ onsets: group, endYear });
        const listed = group.slice(0, group.length - length);
        if (listed.length > 0)
            blocks.push(formatObservance({ onsets: listed }));
        if (length > 0) {
            blocks.push(
                formatObservance({ onsets: group.slice(-length), rule }),
            );
        }
    }

    return [
        "BEGIN:VTIMEZONE",
        `TZID:${escapeIcsText(timeZone)}`,
        ...blocks.flat(),
        "END:VTIMEZONE",
    ];
}

/** Writes a `STANDARD` or `DAYLIGHT` block that starts at the first onset, and repeats by `rule` or at the others. */
function formatObservance({
    onsets,
    rule,
}: {
    onsets: readonly OnsetType[];
    rule?: string | undefined;
}): string[] {
    const { before, after } = onsets[0] as OnsetType;
    const kind = after > before ? "DAYLIGHT" : "STANDARD";
    const [first, ...others] = onsets.map(({ wall }) =>
        formatIcsStamp({ instant: wall, timeZone: "UTC" }),
    );

    return [
        `BEGIN:${kind}`,
        `DTSTART:${first}`,
        `TZOFFSETFROM:${formatOffset(before)}`,
        `TZOFFSETTO:${formatOffset(after)}`,
        ...(rule !== undefined
            ? [`RRULE:${rule}`]
            : others.length > 0
              ? [`RDATE:${others.join(",")}`]
              : []),
        `END:${kind}`,
    ];
}

/** Writes an offset as `+HHMM`, with seconds only when it has them. */
function formatOffset(offsetMinutes: number): string {
    return formatOffsetText({
        offsetMinutes,
        style: "basic",
        useZuluForZero: false,
    });
}

/**
 * Finds how many of the last onsets one yearly rule gives, such as the last
 * Sunday of March at one time of day.
 *
 * @returns The rule and how many onsets it covers, or a length of 0 when it would not cover ten years up to `endYear`.
 */
function findYearlyRule({
    onsets,
    endYear,
}: {
    onsets: readonly OnsetType[];
    endYear: number;
}): { rule: string; length: number } {
    const none = { rule: "", length: 0 };
    let shared: string[] = [];
    let length = 0;
    for (const { wall } of [...onsets].reverse()) {
        const parts = readUtcParts(wall);
        if (parts.year !== endYear - length) break;

        const token = weekdayTokens[isoWeekdayNumber(parts) - 1];
        const time = `${parts.month} ${wall % 86_400_000}`;
        const fits = [`${Math.ceil(parts.day / 7)}${token} ${time}`];
        if (parts.day + 7 > daysInGregorianMonth(parts)) {
            fits.unshift(`-1${token} ${time}`);
        }

        const kept =
            length === 0 ? fits : shared.filter((fit) => fits.includes(fit));
        if (kept.length === 0) break;

        shared = kept;
        length += 1;
    }

    if (length < yearsAhead) return none;

    const [weekday, month] = (shared[0] as string).split(" ");

    return {
        rule: `FREQ=YEARLY;BYMONTH=${month};BYDAY=${weekday}`,
        length,
    };
}

/**
 * Finds the zone a `TZID` names: an IANA name or a fixed offset, a Windows
 * name, or a path that ends in an IANA name, as some calendars write.
 */
export function readIcsTimeZoneName(name: string): string | undefined {
    if (isAcceptedTimeZone(name)) return name;

    const windowsZone = findWindowsTimeZone(name);
    const segments = name.split("/");

    return [
        windowsZone,
        segments.length > 3 ? segments.slice(-3).join("/") : undefined,
        segments.length > 2 ? segments.slice(-2).join("/") : undefined,
    ].find((zone) => zone !== undefined && isAcceptedTimeZone(zone));
}

/**
 * Reads the zones a calendar describes, by `TZID`. A zone with a block that
 * cannot be read is left out, because the other blocks would give wrong times.
 */
export function readFileTimeZones(
    calendar: IcsComponentType,
): Map<string, FileTimeZoneType> {
    const zones = new Map<string, FileTimeZoneType>();
    for (const component of calendar.children) {
        const id = component.lines.find((line) => line.name === "TZID");
        if (component.name !== "VTIMEZONE" || id === undefined) continue;

        const blocks = component.children.map(readObservance);
        const observances = blocks.filter((block) => block !== undefined);
        if (observances.length < blocks.length) continue;

        const rules = observances.filter(({ rule }) => rule !== undefined);
        if (observances.length === 0 || rules.length > maximumZoneRules) {
            continue;
        }

        zones.set(unescapeIcsText(id.value), createFileTimeZone(observances));
    }

    return zones;
}

/** Reads a `STANDARD` or `DAYLIGHT` block, or gives `undefined` when a part it needs is missing. */
function readObservance(
    component: IcsComponentType,
): ObservanceType | undefined {
    const named = (name: string): IcsLineType[] =>
        component.lines.filter((line) => line.name === name);
    const before = parseOffsetText(
        named("TZOFFSETFROM")[0]?.value.trim() ?? "",
    );
    const after = parseOffsetText(named("TZOFFSETTO")[0]?.value.trim() ?? "");
    const start = named("DTSTART")[0]?.value ?? "";
    const onsets = [
        start,
        ...named("RDATE").flatMap(({ value }) => value.split(",")),
    ]
        .map((stamp) => parseIcsStamp({ stamp, timeZone: "UTC" })?.getTime())
        .filter((onset) => onset !== undefined);
    if (before === undefined || after === undefined || onsets.length === 0) {
        return undefined;
    }

    const ruleText = named("RRULE")[0]?.value;
    if (ruleText === undefined) {
        return { onsets, rule: undefined, before, after };
    }

    const rule = parseRecurrenceText({
        value: `DTSTART:${start}\nRRULE:${ruleText}`,
    });

    if (rule === undefined || !isClockChangeRule(rule)) return undefined;
    if (rule.count === undefined) return { onsets, rule, before, after };

    // Each search in a rule with a count starts from its first date again, so
    // the dates of such a rule are listed once instead.
    const counted = occurrencesBetween({
        rule,
        start: rule.start.getTime(),
        end: maximumEpochMilliseconds,
        limit: maximumCountedOnsets,
    });

    return (
        counted && {
            onsets: [...onsets, ...counted.map((date) => date.getTime())],
            rule: undefined,
            before,
            after,
        }
    );
}

/**
 * Whether a rule names a day of the year, as every clock change does. A rule
 * that matches more often could give millions of changes to walk through.
 */
function isClockChangeRule(rule: RecurrenceRuleType): boolean {
    const timesOfDay = [rule.byHour, rule.byMinute, rule.bySecond];
    const start = rule.start.getTime();
    // With an interval, the second year is the next one the rule applies to.
    const days = 366 * ((rule.interval ?? 1) + 1) + 7;

    return (
        rule.frequency === "yearly" &&
        rule.bySetPosition === undefined &&
        timesOfDay.every((times) => (times?.length ?? 1) === 1) &&
        occurrencesBetween({
            rule,
            start,
            end: Math.min(start + days * 86_400_000, maximumEpochMilliseconds),
            limit: maximumOnsetsInTwoYears,
        }) !== undefined
    );
}

/** Turns the blocks of a zone into a lookup. The changes of a year are worked out once, latest first. */
function createFileTimeZone(
    observances: readonly ObservanceType[],
): FileTimeZoneType {
    const years = new Map<number, OnsetType[]>();
    const onsetsOf = (year: number): OnsetType[] => {
        let onsets = years.get(year);
        if (onsets === undefined) {
            onsets = observances
                .flatMap((observance) => onsetsAround({ observance, year }))
                .sort((first, second) => second.wall - first.wall);
            years.set(year, onsets);
        }

        return onsets;
    };

    return {
        offsetAt: (wall) => {
            const current = onsetsOf(readUtcParts(wall).year).find(
                (onset) => onset.wall <= wall,
            );
            const first = observances.reduce((earliest, observance) =>
                (observance.onsets[0] as number) <
                (earliest.onsets[0] as number)
                    ? observance
                    : earliest,
            );

            return current?.after ?? first.before;
        },
        changesIn: (year) =>
            onsetsOf(year)
                .filter(
                    ({ wall, before, after }) =>
                        before !== after && wall >= Date.UTC(year, 0, 1),
                )
                .reverse(),
    };
}

/**
 * Finds a named zone whose offset is that of `fileZone`, with the same
 * changes, from the year of `from` until the end of `untilYear`, or until ten
 * years after `from` or today, whichever is later. A zone in `cache` is not
 * searched for again.
 *
 * @returns The preferred zone when it fits, else the first one that does, or `undefined` when none does or the offset does not change.
 */
export function findSameTimeZone({
    fileZone,
    from,
    untilYear,
    preferred,
    cache,
}: {
    fileZone: FileTimeZoneType;
    from: number;
    untilYear: number | undefined;
    preferred: string;
    cache: Map<string, string | undefined>;
}): string | undefined {
    const startYear = readUtcParts(from).year;
    const endYear =
        untilYear ??
        Math.max(startYear, readUtcParts(Date.now()).year) + yearsAhead;
    if (endYear - startYear >= maximumComparedYears) return undefined;

    const key = `${startYear} ${endYear}`;
    if (cache.has(key)) return cache.get(key);

    const changes: OnsetType[] = [];
    for (let year = startYear; year <= endYear; year += 1) {
        changes.push(...fileZone.changesIn(year));
    }

    const zone =
        changes.length === 0
            ? undefined
            : [preferred, ...Intl.supportedValuesOf("timeZone")].find(
                  (timeZone) =>
                      hasSameChanges({ timeZone, changes, startYear, endYear }),
              );
    cache.set(key, zone);

    return zone;
}

/**
 * Whether a named zone has these changes, and no others, in the years. The
 * offset is compared once a week, because no zone changes it for less.
 */
function hasSameChanges({
    timeZone,
    changes,
    startYear,
    endYear,
}: {
    timeZone: string;
    changes: readonly OnsetType[];
    startYear: number;
    endYear: number;
}): boolean {
    const hasOffset = (from: number, to: number, offset: number): boolean => {
        for (let now = from; now < to; now += millisecondsPerWeek) {
            if (offsetAt(now) !== offset) return false;
        }

        return offsetAt(to - 1) === offset;
    };
    const offsetAt = (epochMilliseconds: number): number =>
        offsetMillisecondsAt({ epochMilliseconds, timeZone }) /
        millisecondsPerMinute;
    let from = Date.UTC(startYear, 0, 1);
    for (const { wall, before } of changes) {
        const instant = wall - before * millisecondsPerMinute;
        if (!hasOffset(from, instant, before)) return false;

        from = instant;
    }

    return hasOffset(
        from,
        Date.UTC(endYear + 1, 0, 1),
        (changes.at(-1) as OnsetType).after,
    );
}

/** The last onset of a block before a year, and its onsets in that year. */
function onsetsAround({
    observance: { onsets, rule, before, after },
    year,
}: {
    observance: ObservanceType;
    year: number;
}): OnsetType[] {
    const yearStart = Date.UTC(year, 0, 1);
    const yearEnd = Date.UTC(year + 1, 0, 1);
    const walls = onsets.filter((wall) => wall < yearEnd);
    if (rule !== undefined) {
        // Outlook starts its rules in 1601. A rule for every year gives the
        // same days from any later year, and those are found fast.
        const start = readUtcParts(rule.start.getTime());
        const canMove = (rule.interval ?? 1) === 1;
        const nearby = canMove
            ? {
                  ...rule,
                  start: new Date(
                      rule.start.getTime() +
                          Math.max(
                              0,
                              Date.UTC(year - 2, 0, 1) -
                                  Date.UTC(start.year, 0, 1),
                          ),
                  ),
              }
            : rule;
        let now = yearEnd;
        while (now >= yearStart) {
            const onset = adjacentOccurrence({
                rule: nearby,
                now,
                direction: -1,
                includeNow: false,
            })?.getTime();
            if (onset === undefined) break;

            walls.push(onset);
            now = onset;
        }
    }

    return walls.map((wall) => ({ wall, before, after }));
}
