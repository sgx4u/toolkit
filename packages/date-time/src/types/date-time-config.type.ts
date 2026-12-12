import type { ConfiguredHolidayType } from "./configured-holiday.type.js";
import type { DisambiguationType, OverflowType } from "./options.type.js";
import type { TimeRangeType, WeekdayType } from "./time.type.js";

/**
 * Defaults bound once by `createDateTime` and the subpath factories.
 *
 * Omitted fields keep the built-in default. A per-call field replaces the
 * bound value for that call. There is no module-level default.
 */
export type DateTimeConfigType = {
    /**
     * IANA time zone, `"UTC"`, or a fixed offset (`+05:30`, `+0530`, `+05`).
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
    /**
     * BCP 47 language tag, or tags in preference order.
     *
     * @defaultValue The runtime's default locale.
     */
    locale?: string | readonly string[];
    /**
     * ISO weekday that starts a week. `1` is Monday and `7` is Sunday.
     *
     * @defaultValue `1`
     */
    weekStartsOn?: WeekdayType;
    /**
     * How many days of the year the first week must contain.
     *
     * `getWeekOfYear` uses this. ISO week functions always use Monday and `4`.
     *
     * @defaultValue `1`
     */
    minimumDaysInFirstWeek?: number;
    /**
     * ISO weekdays that count as business days. Every other weekday is a weekend.
     *
     * @defaultValue `[1, 2, 3, 4, 5]` (Monday through Friday).
     */
    workingDays?: readonly WeekdayType[];
    /**
     * Working windows on a business day. An empty list means the whole day.
     *
     * @defaultValue `[{ start: "09:00", end: "17:00" }]`
     */
    businessHours?: readonly TimeRangeType[];
    /**
     * How a skipped or repeated wall time becomes an instant.
     *
     * @defaultValue `"compatible"`
     */
    disambiguation?: DisambiguationType;
    /**
     * Clock used when a call does not pass `now`.
     *
     * Each call reads it again, so a test can move the clock without
     * building a new instance. A per-call `now` is a date, and it wins.
     *
     * @defaultValue `() => new Date()`
     */
    now?: () => Date;
    /**
     * Holidays closed by business-day functions and `isHoliday`.
     *
     * A date-only string is that calendar date in `timeZone`. Empty means
     * no holidays. There is no shared holiday list.
     *
     * @defaultValue `[]`
     */
    holidays?: readonly ConfiguredHolidayType[];
    /**
     * `numeric` passed to relative-time formatting when a call omits it.
     *
     * @defaultValue `"auto"`
     */
    numeric?: "always" | "auto";
    /**
     * What to do when a calendar day does not exist in the target month.
     *
     * @defaultValue `"constrain"`
     */
    overflow?: OverflowType;
    /**
     * Pattern used by `formatDate` when a call omits `pattern`.
     *
     * @defaultValue No pattern. A call must pass `pattern`.
     */
    formatPattern?: string;
    /**
     * Month the fiscal year starts, from `1` through `12`.
     *
     * @defaultValue None. Fiscal calls must pass it unless the config does.
     */
    fiscalYearStartMonth?: number;
    /**
     * Which calendar year labels a fiscal year.
     *
     * @defaultValue `"end-year"`
     */
    fiscalYearLabel?: "start-year" | "end-year";
    /**
     * Width of relative-time text when a call omits `style`.
     *
     * @defaultValue `"long"`
     */
    relativeTimeStyle?: "long" | "short" | "narrow";
};

/**
 * Keys the caller set on a config object, not the keys that are only optional.
 */
export type RequiredConfigKeysType<Config> = {
    [Key in keyof Config]-?: undefined extends Config[Key] ? never : Key;
}[keyof Config];

/**
 * Makes config-supplied fields optional on a function's parameter object.
 *
 * A field stays required when this config does not provide it. Fields the
 * config always treats as optional stay optional.
 */
export type WithConfigType<
    ArgumentRecord,
    Config extends DateTimeConfigType,
> = Omit<
    ArgumentRecord,
    RequiredConfigKeysType<Config> & keyof ArgumentRecord
> &
    Partial<
        Pick<
            ArgumentRecord,
            RequiredConfigKeysType<Config> & keyof ArgumentRecord
        >
    >;

/** A function that takes one argument object. */
export type ArgumentObjectFunctionType = (callArguments: never) => unknown;

/** Functions whose config-supplied fields are optional on every call. */
export type BoundFunctionsType<
    Functions extends Record<string, ArgumentObjectFunctionType>,
    Config extends DateTimeConfigType,
> = {
    [Name in keyof Functions]: [] extends Parameters<Functions[Name]>
        ? (
              callArguments?: WithConfigType<
                  NonNullable<Parameters<Functions[Name]>[0]>,
                  Config
              >,
          ) => ReturnType<Functions[Name]>
        : (
              callArguments: WithConfigType<
                  Parameters<Functions[Name]>[0],
                  Config
              >,
          ) => ReturnType<Functions[Name]>;
};
