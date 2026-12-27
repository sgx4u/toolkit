import type { DateInputType } from "../types/date-input.type.js";
import type { IntervalInputType } from "../types/interval.type.js";
import type {
    TimeZoneOptionsType,
    WeekOptionsType,
} from "../types/options.type.js";
import type { TimeUnitType } from "../types/time.type.js";

/**
 * One calendar bucket of dates.
 *
 * `start` is included and `end` is excluded, the same half-open range as
 * an interval.
 */
export type DateBucketType = {
    /** The first millisecond of the bucket's unit. */
    start: Date;
    /** The first millisecond of the next unit. The bucket excludes it. */
    end: Date;
    /** The dates that fall in this bucket, in input order. */
    items: Date[];
};

/**
 * One calendar bucket of items.
 *
 * `start` is included and `end` is excluded, the same half-open range as
 * an interval.
 */
export type ItemDateBucketType<Item> = {
    /** The first millisecond of the bucket's unit. */
    start: Date;
    /** The first millisecond of the next unit. The bucket excludes it. */
    end: Date;
    /** The items that fall in this bucket, in input order. */
    items: Item[];
};

type BucketDatesByUnitSharedType = TimeZoneOptionsType &
    WeekOptionsType & {
        /** A time unit, or `"decade"`. */
        unit: TimeUnitType | "decade";
        /**
         * When set, buckets cover this half-open interval, and dates
         * outside it are left out.
         */
        interval?: IntervalInputType;
    };

export type BucketDatesByUnitArgumentsType = BucketDatesByUnitSharedType & {
    /** The dates to group. An invalid date is skipped. */
    dates: readonly DateInputType[];
};

export type BucketDatesByUnitItemArgumentsType<Item> =
    BucketDatesByUnitSharedType & {
        /** The items to group. An item whose date is invalid is skipped. */
        dates: readonly Item[];
        /** Reads the date of one item. */
        getDate: (item: Item) => DateInputType;
    };
