import type { addBusinessDays } from "../add-business-days/add-business-days.js";
import type { addBusinessHours } from "../add-business-hours/add-business-hours.js";
import type { addDuration } from "../add-duration/add-duration.js";
import type { addDurations } from "../add-durations/add-durations.js";
import type { addToTimeOfDay } from "../add-to-time-of-day/add-to-time-of-day.js";
import type { changeTimeZoneKeepingWallTime } from "../change-time-zone-keeping-wall-time/change-time-zone-keeping-wall-time.js";
import type { clampDate } from "../clamp-date/clamp-date.js";
import type { compareDates } from "../compare-dates/compare-dates.js";
import type { compareDurations } from "../compare-durations/compare-durations.js";
import type { compareTimesOfDay } from "../compare-times-of-day/compare-times-of-day.js";
import type { createDate } from "../create-date/create-date.js";
import type { createHolidayPredicate } from "../create-holiday-predicate/create-holiday-predicate.js";
import type { createInterval } from "../create-interval/create-interval.js";
import type { createMonthCalendarGrid } from "../create-month-calendar-grid/create-month-calendar-grid.js";
import type { differenceAsDuration } from "../difference-as-duration/difference-as-duration.js";
import type { differenceInBusinessDays } from "../difference-in-business-days/difference-in-business-days.js";
import type { differenceInBusinessHours } from "../difference-in-business-hours/difference-in-business-hours.js";
import type { differenceInCalendarUnit } from "../difference-in-calendar-unit/difference-in-calendar-unit.js";
import type { differenceInUnit } from "../difference-in-unit/difference-in-unit.js";
import type { divideInterval } from "../divide-interval/divide-interval.js";
import type { doIntervalsOverlap } from "../do-intervals-overlap/do-intervals-overlap.js";
import type { durationToMilliseconds } from "../duration-to-milliseconds/duration-to-milliseconds.js";
import type { endOfUnit } from "../end-of-unit/end-of-unit.js";
import type { findAvailableSlots } from "../find-available-slots/find-available-slots.js";
import type { findClosestDate } from "../find-closest-date/find-closest-date.js";
import type { findClosestDateIndex } from "../find-closest-date-index/find-closest-date-index.js";
import type { formatDateRange } from "../format-date-range/format-date-range.js";
import type { formatDateWithStyle } from "../format-date-with-style/format-date-with-style.js";
import type { formatDuration } from "../format-duration/format-duration.js";
import type { formatDurationAsClock } from "../format-duration-as-clock/format-duration-as-clock.js";
import type { formatDurationCompact } from "../format-duration-compact/format-duration-compact.js";
import type { formatHTTPDate } from "../format-http-date/format-http-date.js";
import type { formatISODate } from "../format-iso-date/format-iso-date.js";
import type { formatISODateTime } from "../format-iso-date-time/format-iso-date-time.js";
import type { formatISODuration } from "../format-iso-duration/format-iso-duration.js";
import type { formatRFC2822Date } from "../format-rfc2822-date/format-rfc2822-date.js";
import type { formatRelativeCalendarDay } from "../format-relative-calendar-day/format-relative-calendar-day.js";
import type { formatRelativeTime } from "../format-relative-time/format-relative-time.js";
import type { formatTimeOfDay } from "../format-time-of-day/format-time-of-day.js";
import type { formatTimeZoneName } from "../format-time-zone-name/format-time-zone-name.js";
import type { formatUTCOffset } from "../format-utc-offset/format-utc-offset.js";
import type { fromExcelSerialDate } from "../from-excel-serial-date/from-excel-serial-date.js";
import type { fromJulianDate } from "../from-julian-date/from-julian-date.js";
import type { fromTemporal } from "../from-temporal/from-temporal.js";
import type { fromUnixSeconds } from "../from-unix-seconds/from-unix-seconds.js";
import type { getAge } from "../get-age/get-age.js";
import type { getAgeAsDuration } from "../get-age-as-duration/get-age-as-duration.js";
import type { getCountdownParts } from "../get-countdown-parts/get-countdown-parts.js";
import type { getDateParts } from "../get-date-parts/get-date-parts.js";
import type { getDayOfYear } from "../get-day-of-year/get-day-of-year.js";
import type { getDaysInMonth } from "../get-days-in-month/get-days-in-month.js";
import type { getDaysInYear } from "../get-days-in-year/get-days-in-year.js";
import type { getEarliestDate } from "../get-earliest-date/get-earliest-date.js";
import type { getEasterSunday } from "../get-easter-sunday/get-easter-sunday.js";
import type { getFiscalQuarter } from "../get-fiscal-quarter/get-fiscal-quarter.js";
import type { getFiscalYear } from "../get-fiscal-year/get-fiscal-year.js";
import type { getFiscalYearInterval } from "../get-fiscal-year-interval/get-fiscal-year-interval.js";
import type { getHoliday } from "../get-holiday/get-holiday.js";
import type { getHolidaysInYear } from "../get-holidays-in-year/get-holidays-in-year.js";
import type { getISOWeek } from "../get-iso-week/get-iso-week.js";
import type { getISOWeekYear } from "../get-iso-week-year/get-iso-week-year.js";
import type { getISOWeeksInYear } from "../get-iso-weeks-in-year/get-iso-weeks-in-year.js";
import type { getIntervalDuration } from "../get-interval-duration/get-interval-duration.js";
import type { getIntervalGaps } from "../get-interval-gaps/get-interval-gaps.js";
import type { getIntervalIntersection } from "../get-interval-intersection/get-interval-intersection.js";
import type { getLatestDate } from "../get-latest-date/get-latest-date.js";
import type { getLocalTimeZone } from "../get-local-time-zone/get-local-time-zone.js";
import type { getLocaleDatePattern } from "../get-locale-date-pattern/get-locale-date-pattern.js";
import type { getMillisecondsUntilNextUnit } from "../get-milliseconds-until-next-unit/get-milliseconds-until-next-unit.js";
import type { getMonthNames } from "../get-month-names/get-month-names.js";
import type { getNextAnniversary } from "../get-next-anniversary/get-next-anniversary.js";
import type { getNextBusinessDay } from "../get-next-business-day/get-next-business-day.js";
import type { getNextBusinessHoursStart } from "../get-next-business-hours-start/get-next-business-hours-start.js";
import type { getNextClosingTime } from "../get-next-closing-time/get-next-closing-time.js";
import type { getNextOpeningTime } from "../get-next-opening-time/get-next-opening-time.js";
import type { getNextTimeZoneTransition } from "../get-next-time-zone-transition/get-next-time-zone-transition.js";
import type { getNextWeekday } from "../get-next-weekday/get-next-weekday.js";
import type { getNthWeekdayOfMonth } from "../get-nth-weekday-of-month/get-nth-weekday-of-month.js";
import type { getObservedDate } from "../get-observed-date/get-observed-date.js";
import type { getPreviousBusinessDay } from "../get-previous-business-day/get-previous-business-day.js";
import type { getPreviousTimeZoneTransition } from "../get-previous-time-zone-transition/get-previous-time-zone-transition.js";
import type { getPreviousWeekday } from "../get-previous-weekday/get-previous-weekday.js";
import type { getQuarter } from "../get-quarter/get-quarter.js";
import type { getRelativeTimeParts } from "../get-relative-time-parts/get-relative-time-parts.js";
import type { getSeason } from "../get-season/get-season.js";
import type { getTimeOfDay } from "../get-time-of-day/get-time-of-day.js";
import type { getTimeZoneDifference } from "../get-time-zone-difference/get-time-zone-difference.js";
import type { getTimeZoneTransitions } from "../get-time-zone-transitions/get-time-zone-transitions.js";
import type { getUTCOffset } from "../get-utc-offset/get-utc-offset.js";
import type { getWallTimeStatus } from "../get-wall-time-status/get-wall-time-status.js";
import type { getWeekOfMonth } from "../get-week-of-month/get-week-of-month.js";
import type { getWeekOfYear } from "../get-week-of-year/get-week-of-year.js";
import type { getWeekdayNames } from "../get-weekday-names/get-weekday-names.js";
import type { isAfter } from "../is-after/is-after.js";
import type { isBefore } from "../is-before/is-before.js";
import type { isBetween } from "../is-between/is-between.js";
import type { isBusinessDay } from "../is-business-day/is-business-day.js";
import type { isDate } from "../is-date/is-date.js";
import type { isDaylightSavingTime } from "../is-daylight-saving-time/is-daylight-saving-time.js";
import type { isFuture } from "../is-future/is-future.js";
import type { isLeapYear } from "../is-leap-year/is-leap-year.js";
import type { isOpenAt } from "../is-open-at/is-open-at.js";
import type { isPast } from "../is-past/is-past.js";
import type { isSameInstant } from "../is-same-instant/is-same-instant.js";
import type { isSameUnit } from "../is-same-unit/is-same-unit.js";
import type { isTimeOfDayInRange } from "../is-time-of-day-in-range/is-time-of-day-in-range.js";
import type { isToday } from "../is-today/is-today.js";
import type { isTomorrow } from "../is-tomorrow/is-tomorrow.js";
import type { isValidDate } from "../is-valid-date/is-valid-date.js";
import type { isValidDuration } from "../is-valid-duration/is-valid-duration.js";
import type { isValidTimeZone } from "../is-valid-time-zone/is-valid-time-zone.js";
import type { isWeekend } from "../is-weekend/is-weekend.js";
import type { isWithinBusinessHours } from "../is-within-business-hours/is-within-business-hours.js";
import type { isWithinInterval } from "../is-within-interval/is-within-interval.js";
import type { isWithinLast } from "../is-within-last/is-within-last.js";
import type { isWithinNext } from "../is-within-next/is-within-next.js";
import type { isYesterday } from "../is-yesterday/is-yesterday.js";
import type { listBusinessDaysInInterval } from "../list-business-days-in-interval/list-business-days-in-interval.js";
import type { listDatesInInterval } from "../list-dates-in-interval/list-dates-in-interval.js";
import type { listTimeZones } from "../list-time-zones/list-time-zones.js";
import type { matchesDatePattern } from "../matches-date-pattern/matches-date-pattern.js";
import type { mergeIntervals } from "../merge-intervals/merge-intervals.js";
import type { millisecondsToDuration } from "../milliseconds-to-duration/milliseconds-to-duration.js";
import type { negateDuration } from "../negate-duration/negate-duration.js";
import type { normalizeDuration } from "../normalize-duration/normalize-duration.js";
import type { parseDateWithPattern } from "../parse-date-with-pattern/parse-date-with-pattern.js";
import type { parseDurationText } from "../parse-duration-text/parse-duration-text.js";
import type { parseHTTPDate } from "../parse-http-date/parse-http-date.js";
import type { parseISODate } from "../parse-iso-date/parse-iso-date.js";
import type { parseISODateTime } from "../parse-iso-date-time/parse-iso-date-time.js";
import type { parseISODuration } from "../parse-iso-duration/parse-iso-duration.js";
import type { parseLocaleDate } from "../parse-locale-date/parse-locale-date.js";
import type { parseRFC2822Date } from "../parse-rfc2822-date/parse-rfc2822-date.js";
import type { parseTimeOfDay } from "../parse-time-of-day/parse-time-of-day.js";
import type { parseUTCOffset } from "../parse-utc-offset/parse-utc-offset.js";
import type { removeDuplicateDates } from "../remove-duplicate-dates/remove-duplicate-dates.js";
import type { reviveISODateTimes } from "../revive-iso-date-times/revive-iso-date-times.js";
import type { roundDuration } from "../round-duration/round-duration.js";
import type { roundToUnit } from "../round-to-unit/round-to-unit.js";
import type { setDateParts } from "../set-date-parts/set-date-parts.js";
import type { sortDates } from "../sort-dates/sort-dates.js";
import type { splitInterval } from "../split-interval/split-interval.js";
import type { startOfUnit } from "../start-of-unit/start-of-unit.js";
import type { subtractDuration } from "../subtract-duration/subtract-duration.js";
import type { subtractIntervals } from "../subtract-intervals/subtract-intervals.js";
import type { toDate } from "../to-date/to-date.js";
import type { toExcelSerialDate } from "../to-excel-serial-date/to-excel-serial-date.js";
import type { toJulianDate } from "../to-julian-date/to-julian-date.js";
import type { toTemporalInstant } from "../to-temporal-instant/to-temporal-instant.js";
import type { toUnixSeconds } from "../to-unix-seconds/to-unix-seconds.js";
import type { getLocaleHourCycle } from "../get-locale-hour-cycle/get-locale-hour-cycle.js";
import type { getLocaleWeekInfo } from "../get-locale-week-info/get-locale-week-info.js";
import type { FormatDateArgumentsType } from "../format-date/format-date.type.js";
import type { formatDate } from "../format-date/format-date.js";
import type { IsHolidayArgumentsType } from "../is-holiday/is-holiday.type.js";
import type { isValidInterval } from "../is-valid-interval/is-valid-interval.js";
import type { HolidayCheckType } from "../is-holiday/is-holiday.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    BoundFunctionsType,
    DateTimeConfigType,
    RequiredConfigKeysType,
    WithConfigType,
} from "../types/date-time-config.type.js";

/** Functions that take one argument object and read defaults from the config. */
export type ConfiguredFunctionsType = {
    addBusinessDays: typeof addBusinessDays;
    addBusinessHours: typeof addBusinessHours;
    addDuration: typeof addDuration;
    addDurations: typeof addDurations;
    addToTimeOfDay: typeof addToTimeOfDay;
    changeTimeZoneKeepingWallTime: typeof changeTimeZoneKeepingWallTime;
    clampDate: typeof clampDate;
    compareDates: typeof compareDates;
    compareDurations: typeof compareDurations;
    compareTimesOfDay: typeof compareTimesOfDay;
    createDate: typeof createDate;
    createHolidayPredicate: typeof createHolidayPredicate;
    createInterval: typeof createInterval;
    createMonthCalendarGrid: typeof createMonthCalendarGrid;
    differenceAsDuration: typeof differenceAsDuration;
    differenceInBusinessDays: typeof differenceInBusinessDays;
    differenceInBusinessHours: typeof differenceInBusinessHours;
    differenceInCalendarUnit: typeof differenceInCalendarUnit;
    differenceInUnit: typeof differenceInUnit;
    divideInterval: typeof divideInterval;
    doIntervalsOverlap: typeof doIntervalsOverlap;
    durationToMilliseconds: typeof durationToMilliseconds;
    endOfUnit: typeof endOfUnit;
    findAvailableSlots: typeof findAvailableSlots;
    findClosestDate: typeof findClosestDate;
    findClosestDateIndex: typeof findClosestDateIndex;
    formatDateRange: typeof formatDateRange;
    formatDateWithStyle: typeof formatDateWithStyle;
    formatDuration: typeof formatDuration;
    formatDurationAsClock: typeof formatDurationAsClock;
    formatDurationCompact: typeof formatDurationCompact;
    formatISODate: typeof formatISODate;
    formatISODateTime: typeof formatISODateTime;
    formatRFC2822Date: typeof formatRFC2822Date;
    formatTimeOfDay: typeof formatTimeOfDay;
    formatTimeZoneName: typeof formatTimeZoneName;
    formatUTCOffset: typeof formatUTCOffset;
    fromExcelSerialDate: typeof fromExcelSerialDate;
    getAge: typeof getAge;
    getAgeAsDuration: typeof getAgeAsDuration;
    getCountdownParts: typeof getCountdownParts;
    getDateParts: typeof getDateParts;
    getDayOfYear: typeof getDayOfYear;
    getDaysInMonth: typeof getDaysInMonth;
    getEarliestDate: typeof getEarliestDate;
    getEasterSunday: typeof getEasterSunday;
    getFiscalQuarter: typeof getFiscalQuarter;
    getFiscalYear: typeof getFiscalYear;
    getFiscalYearInterval: typeof getFiscalYearInterval;
    getHoliday: typeof getHoliday;
    getHolidaysInYear: typeof getHolidaysInYear;
    getISOWeek: typeof getISOWeek;
    getISOWeekYear: typeof getISOWeekYear;
    getIntervalDuration: typeof getIntervalDuration;
    getIntervalGaps: typeof getIntervalGaps;
    getIntervalIntersection: typeof getIntervalIntersection;
    getLatestDate: typeof getLatestDate;
    getLocaleDatePattern: typeof getLocaleDatePattern;
    getMillisecondsUntilNextUnit: typeof getMillisecondsUntilNextUnit;
    getMonthNames: typeof getMonthNames;
    getNextAnniversary: typeof getNextAnniversary;
    getNextBusinessDay: typeof getNextBusinessDay;
    getNextBusinessHoursStart: typeof getNextBusinessHoursStart;
    getNextClosingTime: typeof getNextClosingTime;
    getNextOpeningTime: typeof getNextOpeningTime;
    getNextTimeZoneTransition: typeof getNextTimeZoneTransition;
    getNextWeekday: typeof getNextWeekday;
    getNthWeekdayOfMonth: typeof getNthWeekdayOfMonth;
    getObservedDate: typeof getObservedDate;
    getPreviousBusinessDay: typeof getPreviousBusinessDay;
    getPreviousTimeZoneTransition: typeof getPreviousTimeZoneTransition;
    getPreviousWeekday: typeof getPreviousWeekday;
    getQuarter: typeof getQuarter;
    getSeason: typeof getSeason;
    getTimeOfDay: typeof getTimeOfDay;
    getTimeZoneDifference: typeof getTimeZoneDifference;
    getTimeZoneTransitions: typeof getTimeZoneTransitions;
    getUTCOffset: typeof getUTCOffset;
    getWallTimeStatus: typeof getWallTimeStatus;
    getWeekOfMonth: typeof getWeekOfMonth;
    getWeekOfYear: typeof getWeekOfYear;
    getWeekdayNames: typeof getWeekdayNames;
    isAfter: typeof isAfter;
    isBefore: typeof isBefore;
    isBetween: typeof isBetween;
    isBusinessDay: typeof isBusinessDay;
    isDaylightSavingTime: typeof isDaylightSavingTime;
    isFuture: typeof isFuture;
    isOpenAt: typeof isOpenAt;
    isPast: typeof isPast;
    isSameInstant: typeof isSameInstant;
    isSameUnit: typeof isSameUnit;
    isTimeOfDayInRange: typeof isTimeOfDayInRange;
    isToday: typeof isToday;
    isTomorrow: typeof isTomorrow;
    isWeekend: typeof isWeekend;
    isWithinBusinessHours: typeof isWithinBusinessHours;
    isWithinInterval: typeof isWithinInterval;
    isWithinLast: typeof isWithinLast;
    isWithinNext: typeof isWithinNext;
    isYesterday: typeof isYesterday;
    listBusinessDaysInInterval: typeof listBusinessDaysInInterval;
    listDatesInInterval: typeof listDatesInInterval;
    matchesDatePattern: typeof matchesDatePattern;
    mergeIntervals: typeof mergeIntervals;
    millisecondsToDuration: typeof millisecondsToDuration;
    normalizeDuration: typeof normalizeDuration;
    parseDateWithPattern: typeof parseDateWithPattern;
    parseISODate: typeof parseISODate;
    parseISODateTime: typeof parseISODateTime;
    parseLocaleDate: typeof parseLocaleDate;
    removeDuplicateDates: typeof removeDuplicateDates;
    roundDuration: typeof roundDuration;
    roundToUnit: typeof roundToUnit;
    setDateParts: typeof setDateParts;
    sortDates: typeof sortDates;
    splitInterval: typeof splitInterval;
    startOfUnit: typeof startOfUnit;
    subtractDuration: typeof subtractDuration;
    subtractIntervals: typeof subtractIntervals;
    toDate: typeof toDate;
    toExcelSerialDate: typeof toExcelSerialDate;
};

/** Functions whose `style` also comes from `relativeTimeStyle`. */
export type StyledFunctionsType = {
    formatRelativeCalendarDay: typeof formatRelativeCalendarDay;
    formatRelativeTime: typeof formatRelativeTime;
    getRelativeTimeParts: typeof getRelativeTimeParts;
};

/** Functions that read nothing from the config. */
export type PlainFunctionsType = {
    formatHTTPDate: typeof formatHTTPDate;
    formatISODuration: typeof formatISODuration;
    fromJulianDate: typeof fromJulianDate;
    fromTemporal: typeof fromTemporal;
    fromUnixSeconds: typeof fromUnixSeconds;
    getDaysInYear: typeof getDaysInYear;
    getISOWeeksInYear: typeof getISOWeeksInYear;
    getLocalTimeZone: typeof getLocalTimeZone;
    isDate: typeof isDate;
    isLeapYear: typeof isLeapYear;
    isValidDate: typeof isValidDate;
    isValidDuration: typeof isValidDuration;
    isValidTimeZone: typeof isValidTimeZone;
    listTimeZones: typeof listTimeZones;
    negateDuration: typeof negateDuration;
    parseDurationText: typeof parseDurationText;
    parseHTTPDate: typeof parseHTTPDate;
    parseISODuration: typeof parseISODuration;
    parseRFC2822Date: typeof parseRFC2822Date;
    parseTimeOfDay: typeof parseTimeOfDay;
    parseUTCOffset: typeof parseUTCOffset;
    reviveISODateTimes: typeof reviveISODateTimes;
    toJulianDate: typeof toJulianDate;
    toTemporalInstant: typeof toTemporalInstant;
    toUnixSeconds: typeof toUnixSeconds;
};

/**
 * `formatDate` arguments. `pattern` is optional when the config sets one.
 */
export type FormatDateCallType<Config extends DateTimeConfigType> =
    "formatPattern" extends RequiredConfigKeysType<Config>
        ? Omit<WithConfigType<FormatDateArgumentsType, Config>, "pattern"> & {
              pattern?: string;
          }
        : WithConfigType<FormatDateArgumentsType, Config>;

/** The root functions with one config's defaults already applied. */
export type DateTimeInstanceType<Config extends DateTimeConfigType> =
    PlainFunctionsType &
        BoundFunctionsType<
            ConfiguredFunctionsType & StyledFunctionsType,
            Config
        > & {
            formatDate(
                formatDateArguments: FormatDateCallType<Config>,
            ): ReturnType<typeof formatDate>;

            getLocaleHourCycle: typeof getLocaleHourCycle;

            getLocaleWeekInfo: typeof getLocaleWeekInfo;

            isHoliday(date: DateInputType): boolean;

            isHoliday(
                isHolidayArguments: WithConfigType<
                    IsHolidayArgumentsType,
                    Config
                > & {
                    includeName: true;
                },
            ): HolidayCheckType;

            isHoliday(
                isHolidayArguments: WithConfigType<
                    IsHolidayArgumentsType,
                    Config
                > & {
                    includeName?: false;
                },
            ): boolean;

            isValidInterval: typeof isValidInterval;
        };
