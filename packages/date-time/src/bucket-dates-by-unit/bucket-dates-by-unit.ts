import { endOfInstant, startOfInstant } from "../utils/arithmetic.util.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { IntervalType } from "../types/interval.type.js";
import type { TimeUnitType, WeekdayType } from "../types/time.type.js";
import type {
    BucketDatesByUnitArgumentsType,
    BucketDatesByUnitItemArgumentsType,
    DateBucketType,
    ItemDateBucketType,
} from "./bucket-dates-by-unit.type.js";

const maximumBucketCount = 100_000;

type ResolvedEntryType<Item> = {
    item: Item;
    instant: number;
};

/**
 * Groups dates into consecutive calendar buckets of one unit.
 *
 * Each bucket is half-open: `start` is the first millisecond of the unit, and
 * `end` is the first millisecond of the next unit, so `end` is excluded.
 * `endOfUnit` is one millisecond before that `end`. Buckets follow
 * `startOfUnit`, including its `timeZone`, `weekStartsOn`, and
 * daylight-saving handling: a skipped midnight moves the start forward, and a
 * day the zone skipped whole has no bucket of its own. Every unit from the
 * first valid date through the last is present, empty ones included. With
 * `interval`, buckets cover every unit that overlaps the half-open interval,
 * and dates outside the interval are left out. An empty interval, or a list
 * with no valid date and no `interval`, gives `[]`. Invalid dates are
 * skipped. Items keep input order. Date items are new `Date` objects; other
 * items are the same references. The inputs are not mutated. An unusable zone
 * or interval, or a range that would need more than 100000 buckets, gives
 * `undefined`.
 *
 * @returns Buckets in time order, or `undefined` when the call has no usable answer.
 * @example
 * bucketDatesByUnit({
 *     dates: ["2026-01-01T08:00:00Z", "2026-01-03T18:00:00Z", "2026-01-01T20:00:00Z"],
 *     unit: "day",
 *     timeZone: "UTC",
 * })?.map((bucket) => [bucket.start.toISOString(), bucket.items.length])
 * // [["2026-01-01T00:00:00.000Z", 2], ["2026-01-02T00:00:00.000Z", 0], ["2026-01-03T00:00:00.000Z", 1]]
 * @example
 * bucketDatesByUnit({
 *     dates: [{ at: "2026-01-02T12:00:00Z" }, { at: "2026-01-01T12:00:00Z" }],
 *     unit: "day",
 *     timeZone: "UTC",
 *     getDate: (item) => item.at,
 * })?.map((bucket) => bucket.items.map((item) => item.at))
 * // [["2026-01-01T12:00:00Z"], ["2026-01-02T12:00:00Z"]]
 * @see {@link startOfUnit} Returns the first millisecond of a unit.
 * @see {@link endOfUnit} Returns the last millisecond of a unit.
 * @see {@link createInterval} Builds a half-open interval.
 * @see {@link listDatesInInterval} Lists the dates inside an interval.
 * @see {@link splitInterval} Cuts an interval into pieces of a fixed step.
 * @see {@link isSameUnit} Reports whether two dates fall in the same unit.
 */
export function bucketDatesByUnit(
    bucketDatesByUnitArguments: BucketDatesByUnitArgumentsType,
): DateBucketType[] | undefined;
export function bucketDatesByUnit<Item>(
    bucketDatesByUnitArguments: BucketDatesByUnitItemArgumentsType<Item>,
): ItemDateBucketType<Item>[] | undefined;
export function bucketDatesByUnit<Item>(
    bucketDatesByUnitArguments:
        | BucketDatesByUnitArgumentsType
        | BucketDatesByUnitItemArgumentsType<Item>,
): DateBucketType[] | ItemDateBucketType<Item>[] | undefined {
    const {
        dates,
        unit,
        timeZone,
        weekStartsOn = 1,
        interval: intervalInput,
        getDate,
    } = bucketDatesByUnitArguments as BucketDatesByUnitArgumentsType & {
        getDate?: (item: Item) => DateInputType;
    };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const interval =
        intervalInput === undefined
            ? undefined
            : readIntervalOrUndefined({
                  value: intervalInput,
                  timeZone: zone,
              });
    if (intervalInput !== undefined && interval === undefined) {
        return undefined;
    }

    const resolved = resolveEntries({
        dates: dates as readonly (DateInputType | Item)[],
        getDate,
        timeZone: zone,
        interval,
    });
    const range = bucketRange({
        resolved,
        interval,
        unit,
        timeZone: zone,
        weekStartsOn,
    });
    if (range === "empty") return [];

    const buckets = listBuckets({
        firstStart: range.firstStart,
        lastStart: range.lastStart,
        unit,
        timeZone: zone,
        weekStartsOn,
    });
    if (buckets === undefined) return undefined;

    placeEntries({
        resolved,
        buckets,
        unit,
        timeZone: zone,
        weekStartsOn,
    });

    return buckets as DateBucketType[] | ItemDateBucketType<Item>[];
}

/** Reads each item's date, skipping invalid dates and dates outside `interval`. */
function resolveEntries<Item>({
    dates,
    getDate,
    timeZone,
    interval,
}: {
    dates: readonly (DateInputType | Item)[];
    getDate: ((item: Item) => DateInputType) | undefined;
    timeZone: string;
    interval: IntervalType | undefined;
}): ResolvedEntryType<Date | Item>[] {
    const intervalStart = interval?.start.getTime();
    const intervalEnd = interval?.end.getTime();
    const resolved: ResolvedEntryType<Date | Item>[] = [];
    for (const entry of dates) {
        const value =
            getDate === undefined
                ? (entry as DateInputType)
                : getDate(entry as Item);
        const date = readDateInput({ value, timeZone });
        if (date === undefined) continue;

        const instant = date.getTime();
        if (
            intervalStart !== undefined &&
            intervalEnd !== undefined &&
            (instant < intervalStart || instant >= intervalEnd)
        ) {
            continue;
        }

        resolved.push({
            item: getDate === undefined ? date : (entry as Item),
            instant,
        });
    }

    return resolved;
}

/**
 * The first and last unit starts the buckets cover.
 *
 * @returns The range, or `"empty"` when there is nothing to cover.
 */
function bucketRange<Item>({
    resolved,
    interval,
    unit,
    timeZone,
    weekStartsOn,
}: {
    resolved: readonly ResolvedEntryType<Item>[];
    interval: IntervalType | undefined;
    unit: TimeUnitType | "decade";
    timeZone: string;
    weekStartsOn: WeekdayType;
}): { firstStart: number; lastStart: number } | "empty" {
    let first = Number.POSITIVE_INFINITY;
    let last = Number.NEGATIVE_INFINITY;
    if (interval === undefined) {
        for (const { instant } of resolved) {
            first = Math.min(first, instant);
            last = Math.max(last, instant);
        }
    } else {
        first = interval.start.getTime();
        last = interval.end.getTime() - 1;
    }
    if (last < first) return "empty";

    const startOf = (epochMilliseconds: number): number =>
        startOfInstant({ epochMilliseconds, unit, timeZone, weekStartsOn });

    return { firstStart: startOf(first), lastStart: startOf(last) };
}

/** Consecutive buckets from `firstStart` through `lastStart`. */
function listBuckets({
    firstStart,
    lastStart,
    unit,
    timeZone,
    weekStartsOn,
}: {
    firstStart: number;
    lastStart: number;
    unit: TimeUnitType | "decade";
    timeZone: string;
    weekStartsOn: WeekdayType;
}): DateBucketType[] | undefined {
    const buckets: DateBucketType[] = [];
    let cursor = firstStart;
    while (cursor <= lastStart) {
        if (buckets.length === maximumBucketCount) return undefined;

        const next =
            endOfInstant({
                epochMilliseconds: cursor,
                unit,
                timeZone,
                weekStartsOn,
            }) + 1;
        if (!(next > cursor)) return undefined;

        const start = dateFromInstant(cursor);
        const end = dateFromInstant(next);
        if (start === undefined || end === undefined) return undefined;

        buckets.push({ start, end, items: [] });
        cursor = next;
    }

    return buckets;
}

/** Puts each resolved entry in its bucket, keeping input order. */
function placeEntries<Item>({
    resolved,
    buckets,
    unit,
    timeZone,
    weekStartsOn,
}: {
    resolved: readonly ResolvedEntryType<Item>[];
    buckets: (DateBucketType | ItemDateBucketType<Item>)[];
    unit: TimeUnitType | "decade";
    timeZone: string;
    weekStartsOn: WeekdayType;
}): void {
    const indexByStart = new Map<number, number>();
    for (const [index, bucket] of buckets.entries()) {
        indexByStart.set(bucket.start.getTime(), index);
    }

    for (const entry of resolved) {
        const start = startOfInstant({
            epochMilliseconds: entry.instant,
            unit,
            timeZone,
            weekStartsOn,
        });
        const index = indexByStart.get(start);
        if (index === undefined) continue;

        (buckets[index]!.items as Item[]).push(entry.item);
    }
}
