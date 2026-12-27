import type { CalendarDateType, WeekdayType } from "./time.type.js";

/** How a holiday is classified. */
export type HolidayCategoryType = "public" | "bank" | "optional" | "observance";

/** How a holiday moves when it falls on a weekend. */
export type ObservancePolicyType =
    | "none"
    | "nearest-weekday"
    | "next-weekday"
    | "next-monday"
    | "sunday-to-monday";

/**
 * A rule that places one holiday on the calendar. A field outside its range
 * makes the whole list of rules unusable.
 */
export type HolidayDateRuleType =
    | {
          /** The same day of the same month every year. */
          readonly kind: "fixed";
          /** The month, from 1 through 12. */
          readonly month: number;
          /** The day of the month. 29 February has no holiday in a common year. */
          readonly day: number;
      }
    | {
          /** A weekday counted within a month, such as the last Monday of May. */
          readonly kind: "nth-weekday";
          /** The month, from 1 through 12. */
          readonly month: number;
          /** The weekday, from 1 for Monday through 7 for Sunday. */
          readonly weekday: WeekdayType;
          /**
           * Which one of the month, from 1 through 5, or from -1 for the last
           * through -5. A month without it has no holiday.
           */
          readonly occurrence: number;
      }
    | {
          /**
           * The first given weekday on or after a day of the year, which may
           * be in the next month. The Saturday from 20 to 26 June is
           * `{ month: 6, day: 20, weekday: 6 }`.
           */
          readonly kind: "weekday-on-or-after";
          /** The month of the first day that counts, from 1 through 12. */
          readonly month: number;
          /** The first day of the month that counts. */
          readonly day: number;
          /** The weekday, from 1 for Monday through 7 for Sunday. */
          readonly weekday: WeekdayType;
      }
    | {
          /** A number of days from Easter Sunday. */
          readonly kind: "easter-offset";
          /** The days after Easter Sunday, from -366 through 366. Good Friday is -2. */
          readonly days: number;
          /**
           * Which Easter the days are counted from.
           *
           * @defaultValue `"western"`
           */
          readonly tradition?: "western" | "orthodox";
      }
    | {
          /** The same day of the same month in another calendar. */
          readonly kind: "intl-calendar";
          /** An `Intl` calendar the runtime knows, such as `"hebrew"` or `"islamic-umalqura"`. */
          readonly calendar: string;
          /**
           * The month of that calendar, from 1 through 13. Hebrew months count from Tishri (1);
           * Adar I is 6 and only leap years have it, Adar and Adar II are 7,
           * and Nisan is 8. A Chinese or Korean leap month matches no rule.
           */
          readonly month: number;
          /** The day of that month, from 1 through 31. */
          readonly day: number;
      }
    | {
          /** One listed date for each year, for a holiday no rule can work out. */
          readonly kind: "year-table";
          /** The date of each year, by its year. A year that is not listed has no holiday. */
          readonly dates: Readonly<Record<number, Readonly<CalendarDateType>>>;
      };

/** One named holiday and the rule that places it. */
export type HolidayRuleType = {
    /** The holiday's name. */
    readonly name: string;
    /**
     * Classification shown to callers.
     *
     * @defaultValue `"public"`
     */
    readonly type?: HolidayCategoryType;
    /** The rule that places the holiday on the calendar. */
    readonly date: HolidayDateRuleType;
    /**
     * Substitute day when the holiday falls on a weekend, which is Saturday
     * and Sunday.
     *
     * @defaultValue `"none"`
     */
    readonly observed?: ObservancePolicyType;
    /**
     * First year the rule is active, inclusive, from -271820 through 275759.
     *
     * @defaultValue No lower bound.
     */
    readonly activeFromYear?: number;
    /**
     * Last year the rule is active, inclusive, from -271820 through 275759.
     *
     * @defaultValue No upper bound.
     */
    readonly activeUntilYear?: number;
};

/** A holiday as it falls in one year, including the substitute day. */
export type HolidayType = {
    /** The holiday's name. */
    name: string;
    /** How the holiday is classified. */
    type: HolidayCategoryType;
    /** The calendar date the rule names. */
    date: CalendarDateType;
    /** The date to close, after a weekend observance rule. */
    observedDate: CalendarDateType;
};
