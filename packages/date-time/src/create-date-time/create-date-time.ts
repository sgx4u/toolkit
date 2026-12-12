import { addBusinessDays } from "../add-business-days/add-business-days.js";
import { addBusinessHours } from "../add-business-hours/add-business-hours.js";
import { addDuration } from "../add-duration/add-duration.js";
import { addDurations } from "../add-durations/add-durations.js";
import { addToTimeOfDay } from "../add-to-time-of-day/add-to-time-of-day.js";
import { changeTimeZoneKeepingWallTime } from "../change-time-zone-keeping-wall-time/change-time-zone-keeping-wall-time.js";
import { clampDate } from "../clamp-date/clamp-date.js";
import { compareDates } from "../compare-dates/compare-dates.js";
import { compareDurations } from "../compare-durations/compare-durations.js";
import { compareTimesOfDay } from "../compare-times-of-day/compare-times-of-day.js";
import { createDate } from "../create-date/create-date.js";
import { createHolidayPredicate } from "../create-holiday-predicate/create-holiday-predicate.js";
import { createInterval } from "../create-interval/create-interval.js";
import { createMonthCalendarGrid } from "../create-month-calendar-grid/create-month-calendar-grid.js";
import { differenceAsDuration } from "../difference-as-duration/difference-as-duration.js";
import { differenceInBusinessDays } from "../difference-in-business-days/difference-in-business-days.js";
import { differenceInBusinessHours } from "../difference-in-business-hours/difference-in-business-hours.js";
import { differenceInCalendarUnit } from "../difference-in-calendar-unit/difference-in-calendar-unit.js";
import { differenceInUnit } from "../difference-in-unit/difference-in-unit.js";
import { divideInterval } from "../divide-interval/divide-interval.js";
import { doIntervalsOverlap } from "../do-intervals-overlap/do-intervals-overlap.js";
import { durationToMilliseconds } from "../duration-to-milliseconds/duration-to-milliseconds.js";
import { endOfUnit } from "../end-of-unit/end-of-unit.js";
import { findAvailableSlots } from "../find-available-slots/find-available-slots.js";
import { findClosestDate } from "../find-closest-date/find-closest-date.js";
import { findClosestDateIndex } from "../find-closest-date-index/find-closest-date-index.js";
import { formatDate } from "../format-date/format-date.js";
import { formatDateRange } from "../format-date-range/format-date-range.js";
import { formatDateWithStyle } from "../format-date-with-style/format-date-with-style.js";
import { formatDuration } from "../format-duration/format-duration.js";
import { formatDurationAsClock } from "../format-duration-as-clock/format-duration-as-clock.js";
import { formatDurationCompact } from "../format-duration-compact/format-duration-compact.js";
import { formatHttpDate } from "../format-http-date/format-http-date.js";
import { formatIsoDate } from "../format-iso-date/format-iso-date.js";
import { formatIsoDateTime } from "../format-iso-date-time/format-iso-date-time.js";
import { formatIsoDuration } from "../format-iso-duration/format-iso-duration.js";
import { formatRfc2822Date } from "../format-rfc2822-date/format-rfc2822-date.js";
import { formatRelativeCalendarDay } from "../format-relative-calendar-day/format-relative-calendar-day.js";
import { formatRelativeTime } from "../format-relative-time/format-relative-time.js";
import { formatTimeOfDay } from "../format-time-of-day/format-time-of-day.js";
import { formatTimeZoneName } from "../format-time-zone-name/format-time-zone-name.js";
import { formatUtcOffset } from "../format-utc-offset/format-utc-offset.js";
import { fromExcelSerialDate } from "../from-excel-serial-date/from-excel-serial-date.js";
import { fromJulianDate } from "../from-julian-date/from-julian-date.js";
import { fromTemporal } from "../from-temporal/from-temporal.js";
import { fromUnixSeconds } from "../from-unix-seconds/from-unix-seconds.js";
import { getAge } from "../get-age/get-age.js";
import { getAgeAsDuration } from "../get-age-as-duration/get-age-as-duration.js";
import { getCountdownParts } from "../get-countdown-parts/get-countdown-parts.js";
import { getDateParts } from "../get-date-parts/get-date-parts.js";
import { getDayOfYear } from "../get-day-of-year/get-day-of-year.js";
import { getDaysInMonth } from "../get-days-in-month/get-days-in-month.js";
import { getDaysInYear } from "../get-days-in-year/get-days-in-year.js";
import { getEarliestDate } from "../get-earliest-date/get-earliest-date.js";
import { getEasterSunday } from "../get-easter-sunday/get-easter-sunday.js";
import { getFiscalQuarter } from "../get-fiscal-quarter/get-fiscal-quarter.js";
import { getFiscalYear } from "../get-fiscal-year/get-fiscal-year.js";
import { getFiscalYearInterval } from "../get-fiscal-year-interval/get-fiscal-year-interval.js";
import { getHoliday } from "../get-holiday/get-holiday.js";
import { getHolidaysInYear } from "../get-holidays-in-year/get-holidays-in-year.js";
import { getIsoWeek } from "../get-iso-week/get-iso-week.js";
import { getIsoWeekYear } from "../get-iso-week-year/get-iso-week-year.js";
import { getIsoWeeksInYear } from "../get-iso-weeks-in-year/get-iso-weeks-in-year.js";
import { getIntervalDuration } from "../get-interval-duration/get-interval-duration.js";
import { getIntervalGaps } from "../get-interval-gaps/get-interval-gaps.js";
import { getIntervalIntersection } from "../get-interval-intersection/get-interval-intersection.js";
import { getLatestDate } from "../get-latest-date/get-latest-date.js";
import { getLocalTimeZone } from "../get-local-time-zone/get-local-time-zone.js";
import { getLocaleDatePattern } from "../get-locale-date-pattern/get-locale-date-pattern.js";
import { getLocaleHourCycle } from "../get-locale-hour-cycle/get-locale-hour-cycle.js";
import { getLocaleWeekInfo } from "../get-locale-week-info/get-locale-week-info.js";
import { getMillisecondsUntilNextUnit } from "../get-milliseconds-until-next-unit/get-milliseconds-until-next-unit.js";
import { getMonthNames } from "../get-month-names/get-month-names.js";
import { getNextAnniversary } from "../get-next-anniversary/get-next-anniversary.js";
import { getNextBusinessDay } from "../get-next-business-day/get-next-business-day.js";
import { getNextBusinessHoursStart } from "../get-next-business-hours-start/get-next-business-hours-start.js";
import { getNextClosingTime } from "../get-next-closing-time/get-next-closing-time.js";
import { getNextOpeningTime } from "../get-next-opening-time/get-next-opening-time.js";
import { getNextTimeZoneTransition } from "../get-next-time-zone-transition/get-next-time-zone-transition.js";
import { getNextWeekday } from "../get-next-weekday/get-next-weekday.js";
import { getNthWeekdayOfMonth } from "../get-nth-weekday-of-month/get-nth-weekday-of-month.js";
import { getObservedDate } from "../get-observed-date/get-observed-date.js";
import { getPreviousBusinessDay } from "../get-previous-business-day/get-previous-business-day.js";
import { getPreviousTimeZoneTransition } from "../get-previous-time-zone-transition/get-previous-time-zone-transition.js";
import { getPreviousWeekday } from "../get-previous-weekday/get-previous-weekday.js";
import { getQuarter } from "../get-quarter/get-quarter.js";
import { getRelativeTimeParts } from "../get-relative-time-parts/get-relative-time-parts.js";
import { getSeason } from "../get-season/get-season.js";
import { getTimeOfDay } from "../get-time-of-day/get-time-of-day.js";
import { getTimeZoneDifference } from "../get-time-zone-difference/get-time-zone-difference.js";
import { getTimeZoneTransitions } from "../get-time-zone-transitions/get-time-zone-transitions.js";
import { getUtcOffset } from "../get-utc-offset/get-utc-offset.js";
import { getWallTimeStatus } from "../get-wall-time-status/get-wall-time-status.js";
import { getWeekOfMonth } from "../get-week-of-month/get-week-of-month.js";
import { getWeekOfYear } from "../get-week-of-year/get-week-of-year.js";
import { getWeekdayNames } from "../get-weekday-names/get-weekday-names.js";
import { isAfter } from "../is-after/is-after.js";
import { isBefore } from "../is-before/is-before.js";
import { isBetween } from "../is-between/is-between.js";
import { isBusinessDay } from "../is-business-day/is-business-day.js";
import { isDate } from "../is-date/is-date.js";
import { isDaylightSavingTime } from "../is-daylight-saving-time/is-daylight-saving-time.js";
import { isFuture } from "../is-future/is-future.js";
import { isHoliday } from "../is-holiday/is-holiday.js";
import { isLeapYear } from "../is-leap-year/is-leap-year.js";
import { isOpenAt } from "../is-open-at/is-open-at.js";
import { isPast } from "../is-past/is-past.js";
import { isSameInstant } from "../is-same-instant/is-same-instant.js";
import { isSameUnit } from "../is-same-unit/is-same-unit.js";
import { isTimeOfDayInRange } from "../is-time-of-day-in-range/is-time-of-day-in-range.js";
import { isToday } from "../is-today/is-today.js";
import { isTomorrow } from "../is-tomorrow/is-tomorrow.js";
import { isValidDate } from "../is-valid-date/is-valid-date.js";
import { isValidDuration } from "../is-valid-duration/is-valid-duration.js";
import { isValidInterval } from "../is-valid-interval/is-valid-interval.js";
import { isValidTimeZone } from "../is-valid-time-zone/is-valid-time-zone.js";
import { isWeekend } from "../is-weekend/is-weekend.js";
import { isWithinBusinessHours } from "../is-within-business-hours/is-within-business-hours.js";
import { isWithinInterval } from "../is-within-interval/is-within-interval.js";
import { isWithinLast } from "../is-within-last/is-within-last.js";
import { isWithinNext } from "../is-within-next/is-within-next.js";
import { isYesterday } from "../is-yesterday/is-yesterday.js";
import { listBusinessDaysInInterval } from "../list-business-days-in-interval/list-business-days-in-interval.js";
import { listDatesInInterval } from "../list-dates-in-interval/list-dates-in-interval.js";
import { listTimeZones } from "../list-time-zones/list-time-zones.js";
import { matchesDatePattern } from "../matches-date-pattern/matches-date-pattern.js";
import { mergeIntervals } from "../merge-intervals/merge-intervals.js";
import { millisecondsToDuration } from "../milliseconds-to-duration/milliseconds-to-duration.js";
import { negateDuration } from "../negate-duration/negate-duration.js";
import { normalizeDuration } from "../normalize-duration/normalize-duration.js";
import { parseDateWithPattern } from "../parse-date-with-pattern/parse-date-with-pattern.js";
import { parseDurationText } from "../parse-duration-text/parse-duration-text.js";
import { parseHttpDate } from "../parse-http-date/parse-http-date.js";
import { parseIsoDate } from "../parse-iso-date/parse-iso-date.js";
import { parseIsoDateTime } from "../parse-iso-date-time/parse-iso-date-time.js";
import { parseIsoDuration } from "../parse-iso-duration/parse-iso-duration.js";
import { parseLocaleDate } from "../parse-locale-date/parse-locale-date.js";
import { parseRfc2822Date } from "../parse-rfc2822-date/parse-rfc2822-date.js";
import { parseTimeOfDay } from "../parse-time-of-day/parse-time-of-day.js";
import { parseUtcOffset } from "../parse-utc-offset/parse-utc-offset.js";
import { removeDuplicateDates } from "../remove-duplicate-dates/remove-duplicate-dates.js";
import { reviveIsoDateTimes } from "../revive-iso-date-times/revive-iso-date-times.js";
import { roundDuration } from "../round-duration/round-duration.js";
import { roundToUnit } from "../round-to-unit/round-to-unit.js";
import { setDateParts } from "../set-date-parts/set-date-parts.js";
import { sortDates } from "../sort-dates/sort-dates.js";
import { splitInterval } from "../split-interval/split-interval.js";
import { startOfUnit } from "../start-of-unit/start-of-unit.js";
import { subtractDuration } from "../subtract-duration/subtract-duration.js";
import { subtractIntervals } from "../subtract-intervals/subtract-intervals.js";
import { toDate } from "../to-date/to-date.js";
import { toExcelSerialDate } from "../to-excel-serial-date/to-excel-serial-date.js";
import { toJulianDate } from "../to-julian-date/to-julian-date.js";
import { toTemporalInstant } from "../to-temporal-instant/to-temporal-instant.js";
import { toUnixSeconds } from "../to-unix-seconds/to-unix-seconds.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { DateTimeConfigType } from "../types/date-time-config.type.js";
import {
    applyDateTimeConfig,
    bindDateTimeConfig,
    freezeDateTimeConfig,
} from "../utils/config.util.js";
import type {
    ConfiguredFunctionsType,
    DateTimeInstanceType,
    PlainFunctionsType,
} from "./create-date-time.type.js";

const configuredFunctions: ConfiguredFunctionsType = {
    addBusinessDays,
    addBusinessHours,
    addDuration,
    addDurations,
    addToTimeOfDay,
    changeTimeZoneKeepingWallTime,
    clampDate,
    compareDates,
    compareDurations,
    compareTimesOfDay,
    createDate,
    createHolidayPredicate,
    createInterval,
    createMonthCalendarGrid,
    differenceAsDuration,
    differenceInBusinessDays,
    differenceInBusinessHours,
    differenceInCalendarUnit,
    differenceInUnit,
    divideInterval,
    doIntervalsOverlap,
    durationToMilliseconds,
    endOfUnit,
    findAvailableSlots,
    findClosestDate,
    findClosestDateIndex,
    formatDateRange,
    formatDateWithStyle,
    formatDuration,
    formatDurationAsClock,
    formatDurationCompact,
    formatIsoDate,
    formatIsoDateTime,
    formatRelativeCalendarDay,
    formatRelativeTime,
    formatRfc2822Date,
    formatTimeOfDay,
    formatTimeZoneName,
    formatUtcOffset,
    fromExcelSerialDate,
    getAge,
    getAgeAsDuration,
    getCountdownParts,
    getDateParts,
    getDayOfYear,
    getDaysInMonth,
    getEarliestDate,
    getEasterSunday,
    getFiscalQuarter,
    getFiscalYear,
    getFiscalYearInterval,
    getHoliday,
    getHolidaysInYear,
    getIsoWeek,
    getIsoWeekYear,
    getIntervalDuration,
    getIntervalGaps,
    getIntervalIntersection,
    getLatestDate,
    getLocaleDatePattern,
    getMillisecondsUntilNextUnit,
    getMonthNames,
    getNextAnniversary,
    getNextBusinessDay,
    getNextBusinessHoursStart,
    getNextClosingTime,
    getNextOpeningTime,
    getNextTimeZoneTransition,
    getNextWeekday,
    getNthWeekdayOfMonth,
    getObservedDate,
    getPreviousBusinessDay,
    getPreviousTimeZoneTransition,
    getPreviousWeekday,
    getQuarter,
    getRelativeTimeParts,
    getSeason,
    getTimeOfDay,
    getTimeZoneDifference,
    getTimeZoneTransitions,
    getUtcOffset,
    getWallTimeStatus,
    getWeekOfMonth,
    getWeekOfYear,
    getWeekdayNames,
    isAfter,
    isBefore,
    isBetween,
    isBusinessDay,
    isDaylightSavingTime,
    isFuture,
    isOpenAt,
    isPast,
    isSameInstant,
    isSameUnit,
    isTimeOfDayInRange,
    isToday,
    isTomorrow,
    isWeekend,
    isWithinBusinessHours,
    isWithinInterval,
    isWithinLast,
    isWithinNext,
    isYesterday,
    listBusinessDaysInInterval,
    listDatesInInterval,
    matchesDatePattern,
    mergeIntervals,
    millisecondsToDuration,
    normalizeDuration,
    parseDateWithPattern,
    parseIsoDate,
    parseIsoDateTime,
    parseLocaleDate,
    removeDuplicateDates,
    roundDuration,
    roundToUnit,
    setDateParts,
    sortDates,
    splitInterval,
    startOfUnit,
    subtractDuration,
    subtractIntervals,
    toDate,
    toExcelSerialDate,
};

const plainFunctions: PlainFunctionsType = {
    formatHttpDate,
    formatIsoDuration,
    fromJulianDate,
    fromTemporal,
    fromUnixSeconds,
    getDaysInYear,
    getIsoWeeksInYear,
    getLocalTimeZone,
    isDate,
    isLeapYear,
    isValidDate,
    isValidDuration,
    isValidTimeZone,
    listTimeZones,
    negateDuration,
    parseDurationText,
    parseHttpDate,
    parseIsoDuration,
    parseRfc2822Date,
    parseTimeOfDay,
    parseUtcOffset,
    reviveIsoDateTimes,
    toJulianDate,
    toTemporalInstant,
    toUnixSeconds,
};

/**
 * Builds a date-time toolkit with defaults bound in.
 *
 * The returned object has no shared mutable state. Two instances can use
 * different zones, calendars, and clocks at the same time. The config is
 * checked once and then frozen. Standalone functions keep the built-in
 * defaults: Monday week start, the system time zone, an empty holiday
 * list, and Monday through Friday business days.
 *
 * @param config - Defaults for every call. Omit it to keep the built-in defaults.
 * @throws {@link TypeError} When a config field has the wrong type.
 * @throws {@link RangeError} When a zone, locale, weekday, or other setting is unusable.
 * @example
 * const dateTime = createDateTime({
 *   weekStartsOn: 7,
 *   timeZone: "Asia/Kolkata",
 * });
 */
export function createDateTime<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): DateTimeInstanceType<Config> {
    const frozen = freezeDateTimeConfig({
        config,
        functionName: "createDateTime",
    });
    const firstLocale = [frozen.locale].flat()[0];

    return {
        ...plainFunctions,
        ...bindDateTimeConfig({
            config: frozen,
            functions: configuredFunctions,
        }),
        ...bindDateTimeConfig({
            config: frozen,
            functions: { formatRelativeTime },
            extras: { style: frozen.relativeTimeStyle },
        }),
        ...bindDateTimeConfig({
            config: frozen,
            functions: { formatDate },
            extras: { pattern: frozen.formatPattern },
        }),
        ...bindDateTimeConfig({
            config: frozen,
            functions: { parseIsoDateTime },
            extras: { defaultTimeZone: frozen.timeZone },
        }),

        getLocaleHourCycle: (locale: string | undefined = firstLocale) =>
            getLocaleHourCycle(locale),

        getLocaleWeekInfo: (locale: string | undefined = firstLocale) =>
            getLocaleWeekInfo(locale),

        isHoliday: (dateOrArguments: DateInputType | object) =>
            isHoliday(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments:
                        typeof dateOrArguments === "object" &&
                        dateOrArguments !== null &&
                        "date" in dateOrArguments
                            ? dateOrArguments
                            : { date: dateOrArguments },
                }) as Parameters<typeof isHoliday>[0],
            ),

        isValidInterval: (
            value: unknown,
            options: { timeZone?: string } = {},
        ) =>
            isValidInterval(
                value,
                applyDateTimeConfig({ config: frozen, callArguments: options }),
            ),
    } as DateTimeInstanceType<Config>;
}
