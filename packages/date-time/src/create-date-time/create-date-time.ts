import {
    applyDateTimeConfig,
    freezeDateTimeConfig,
} from "../utils/config.util.js";
import type {
    DateTimeConfigType,
    WithConfigType,
} from "../types/date-time-config.type.js";
import { addBusinessDays as addBusinessDaysFunction } from "../add-business-days/add-business-days.js";
import { addBusinessHours as addBusinessHoursFunction } from "../add-business-hours/add-business-hours.js";
import { addDurations as addDurationsFunction } from "../add-durations/add-durations.js";
import { addToTimeOfDay as addToTimeOfDayFunction } from "../add-to-time-of-day/add-to-time-of-day.js";
import { addDuration as addDurationFunction } from "../add-duration/add-duration.js";
import { clampDate as clampDateFunction } from "../clamp-date/clamp-date.js";
import { differenceInBusinessDays as differenceInBusinessDaysFunction } from "../difference-in-business-days/difference-in-business-days.js";
import { differenceInBusinessHours as differenceInBusinessHoursFunction } from "../difference-in-business-hours/difference-in-business-hours.js";
import { changeTimeZoneKeepingWallTime as changeTimeZoneKeepingWallTimeFunction } from "../change-time-zone-keeping-wall-time/change-time-zone-keeping-wall-time.js";
import { compareDates as compareDatesFunction } from "../compare-dates/compare-dates.js";
import { compareDurations as compareDurationsFunction } from "../compare-durations/compare-durations.js";
import { compareTimesOfDay as compareTimesOfDayFunction } from "../compare-times-of-day/compare-times-of-day.js";
import { createDate as createDateFunction } from "../create-date/create-date.js";
import { createHolidayPredicate as createHolidayPredicateFunction } from "../create-holiday-predicate/create-holiday-predicate.js";
import { createInterval as createIntervalFunction } from "../create-interval/create-interval.js";
import { divideInterval as divideIntervalFunction } from "../divide-interval/divide-interval.js";
import { getIntervalDuration as getIntervalDurationFunction } from "../get-interval-duration/get-interval-duration.js";
import { getIntervalGaps as getIntervalGapsFunction } from "../get-interval-gaps/get-interval-gaps.js";
import { doIntervalsOverlap as doIntervalsOverlapFunction } from "../do-intervals-overlap/do-intervals-overlap.js";
import { getIntervalIntersection as getIntervalIntersectionFunction } from "../get-interval-intersection/get-interval-intersection.js";
import { isValidInterval as isValidIntervalFunction } from "../is-valid-interval/is-valid-interval.js";
import { isTimeOfDayInRange as isTimeOfDayInRangeFunction } from "../is-time-of-day-in-range/is-time-of-day-in-range.js";
import { isWithinInterval as isWithinIntervalFunction } from "../is-within-interval/is-within-interval.js";
import { listDatesInInterval as listDatesInIntervalFunction } from "../list-dates-in-interval/list-dates-in-interval.js";
import { matchesDatePattern as matchesDatePatternFunction } from "../matches-date-pattern/matches-date-pattern.js";
import { mergeIntervals as mergeIntervalsFunction } from "../merge-intervals/merge-intervals.js";
import { splitInterval as splitIntervalFunction } from "../split-interval/split-interval.js";
import { subtractIntervals as subtractIntervalsFunction } from "../subtract-intervals/subtract-intervals.js";
import { endOfUnit as endOfUnitFunction } from "../end-of-unit/end-of-unit.js";
import { findAvailableSlots as findAvailableSlotsFunction } from "../find-available-slots/find-available-slots.js";
import { findClosestDate as findClosestDateFunction } from "../find-closest-date/find-closest-date.js";
import { findClosestDateIndex as findClosestDateIndexFunction } from "../find-closest-date-index/find-closest-date-index.js";
import { getDateParts as getDatePartsFunction } from "../get-date-parts/get-date-parts.js";
import { getEasterSunday as getEasterSundayFunction } from "../get-easter-sunday/get-easter-sunday.js";
import { getHoliday as getHolidayFunction } from "../get-holiday/get-holiday.js";
import { getHolidaysInYear as getHolidaysInYearFunction } from "../get-holidays-in-year/get-holidays-in-year.js";
import { getObservedDate as getObservedDateFunction } from "../get-observed-date/get-observed-date.js";
import { getDaysInMonth as getDaysInMonthFunction } from "../get-days-in-month/get-days-in-month.js";
import { getDaysInYear as getDaysInYearFunction } from "../get-days-in-year/get-days-in-year.js";
import { getEarliestDate as getEarliestDateFunction } from "../get-earliest-date/get-earliest-date.js";
import { getLatestDate as getLatestDateFunction } from "../get-latest-date/get-latest-date.js";
import { getLocalTimeZone as getLocalTimeZoneFunction } from "../get-local-time-zone/get-local-time-zone.js";
import { getNextBusinessDay as getNextBusinessDayFunction } from "../get-next-business-day/get-next-business-day.js";
import { getNextBusinessHoursStart as getNextBusinessHoursStartFunction } from "../get-next-business-hours-start/get-next-business-hours-start.js";
import { getPreviousBusinessDay as getPreviousBusinessDayFunction } from "../get-previous-business-day/get-previous-business-day.js";
import { getNextClosingTime as getNextClosingTimeFunction } from "../get-next-closing-time/get-next-closing-time.js";
import { getNextOpeningTime as getNextOpeningTimeFunction } from "../get-next-opening-time/get-next-opening-time.js";
import { getNextTimeZoneTransition as getNextTimeZoneTransitionFunction } from "../get-next-time-zone-transition/get-next-time-zone-transition.js";
import { getPreviousTimeZoneTransition as getPreviousTimeZoneTransitionFunction } from "../get-previous-time-zone-transition/get-previous-time-zone-transition.js";
import { getTimeZoneTransitions as getTimeZoneTransitionsFunction } from "../get-time-zone-transitions/get-time-zone-transitions.js";
import { getWallTimeStatus as getWallTimeStatusFunction } from "../get-wall-time-status/get-wall-time-status.js";
import { getNextWeekday as getNextWeekdayFunction } from "../get-next-weekday/get-next-weekday.js";
import { getNthWeekdayOfMonth as getNthWeekdayOfMonthFunction } from "../get-nth-weekday-of-month/get-nth-weekday-of-month.js";
import { getPreviousWeekday as getPreviousWeekdayFunction } from "../get-previous-weekday/get-previous-weekday.js";
import { getTimeZoneDifference as getTimeZoneDifferenceFunction } from "../get-time-zone-difference/get-time-zone-difference.js";
import { getUTCOffset as getUTCOffsetFunction } from "../get-utc-offset/get-utc-offset.js";
import { isAfter as isAfterFunction } from "../is-after/is-after.js";
import { isBusinessDay as isBusinessDayFunction } from "../is-business-day/is-business-day.js";
import { isWithinBusinessHours as isWithinBusinessHoursFunction } from "../is-within-business-hours/is-within-business-hours.js";
import { listBusinessDaysInInterval as listBusinessDaysInIntervalFunction } from "../list-business-days-in-interval/list-business-days-in-interval.js";
import { isBefore as isBeforeFunction } from "../is-before/is-before.js";
import { isBetween as isBetweenFunction } from "../is-between/is-between.js";
import { isDate as isDateFunction } from "../is-date/is-date.js";
import { isDaylightSavingTime as isDaylightSavingTimeFunction } from "../is-daylight-saving-time/is-daylight-saving-time.js";
import { isHoliday as isHolidayFunction } from "../is-holiday/is-holiday.js";
import { isLeapYear as isLeapYearFunction } from "../is-leap-year/is-leap-year.js";
import { isOpenAt as isOpenAtFunction } from "../is-open-at/is-open-at.js";
import { isSameInstant as isSameInstantFunction } from "../is-same-instant/is-same-instant.js";
import { isSameUnit as isSameUnitFunction } from "../is-same-unit/is-same-unit.js";
import { isValidDate as isValidDateFunction } from "../is-valid-date/is-valid-date.js";
import { isValidTimeZone as isValidTimeZoneFunction } from "../is-valid-time-zone/is-valid-time-zone.js";
import { removeDuplicateDates as removeDuplicateDatesFunction } from "../remove-duplicate-dates/remove-duplicate-dates.js";
import { roundDuration as roundDurationFunction } from "../round-duration/round-duration.js";
import { roundToUnit as roundToUnitFunction } from "../round-to-unit/round-to-unit.js";
import { setDateParts as setDatePartsFunction } from "../set-date-parts/set-date-parts.js";
import { sortDates as sortDatesFunction } from "../sort-dates/sort-dates.js";
import { startOfUnit as startOfUnitFunction } from "../start-of-unit/start-of-unit.js";
import { subtractDuration as subtractDurationFunction } from "../subtract-duration/subtract-duration.js";
import { toDate as toDateFunction } from "../to-date/to-date.js";
import { differenceInUnit as differenceInUnitFunction } from "../difference-in-unit/difference-in-unit.js";
import { durationToMilliseconds as durationToMillisecondsFunction } from "../duration-to-milliseconds/duration-to-milliseconds.js";
import { differenceInCalendarUnit as differenceInCalendarUnitFunction } from "../difference-in-calendar-unit/difference-in-calendar-unit.js";
import { differenceAsDuration as differenceAsDurationFunction } from "../difference-as-duration/difference-as-duration.js";
import { getAge as getAgeFunction } from "../get-age/get-age.js";
import { getAgeAsDuration as getAgeAsDurationFunction } from "../get-age-as-duration/get-age-as-duration.js";
import { getNextAnniversary as getNextAnniversaryFunction } from "../get-next-anniversary/get-next-anniversary.js";
import { getCountdownParts as getCountdownPartsFunction } from "../get-countdown-parts/get-countdown-parts.js";
import { isToday as isTodayFunction } from "../is-today/is-today.js";
import { isTomorrow as isTomorrowFunction } from "../is-tomorrow/is-tomorrow.js";
import { isYesterday as isYesterdayFunction } from "../is-yesterday/is-yesterday.js";
import { isPast as isPastFunction } from "../is-past/is-past.js";
import { isFuture as isFutureFunction } from "../is-future/is-future.js";
import { isWeekend as isWeekendFunction } from "../is-weekend/is-weekend.js";
import { isWithinNext as isWithinNextFunction } from "../is-within-next/is-within-next.js";
import { isWithinLast as isWithinLastFunction } from "../is-within-last/is-within-last.js";
import { getMillisecondsUntilNextUnit as getMillisecondsUntilNextUnitFunction } from "../get-milliseconds-until-next-unit/get-milliseconds-until-next-unit.js";
import { getDayOfYear as getDayOfYearFunction } from "../get-day-of-year/get-day-of-year.js";
import { getISOWeek as getISOWeekFunction } from "../get-iso-week/get-iso-week.js";
import { getISOWeekYear as getISOWeekYearFunction } from "../get-iso-week-year/get-iso-week-year.js";
import { getISOWeeksInYear as getISOWeeksInYearFunction } from "../get-iso-weeks-in-year/get-iso-weeks-in-year.js";
import { getWeekOfYear as getWeekOfYearFunction } from "../get-week-of-year/get-week-of-year.js";
import { getWeekOfMonth as getWeekOfMonthFunction } from "../get-week-of-month/get-week-of-month.js";
import { getWeekdayNames as getWeekdayNamesFunction } from "../get-weekday-names/get-weekday-names.js";
import { getQuarter as getQuarterFunction } from "../get-quarter/get-quarter.js";
import { getSeason as getSeasonFunction } from "../get-season/get-season.js";
import { getTimeOfDay as getTimeOfDayFunction } from "../get-time-of-day/get-time-of-day.js";
import { listTimeZones as listTimeZonesFunction } from "../list-time-zones/list-time-zones.js";
import { millisecondsToDuration as millisecondsToDurationFunction } from "../milliseconds-to-duration/milliseconds-to-duration.js";
import { negateDuration as negateDurationFunction } from "../negate-duration/negate-duration.js";
import { normalizeDuration as normalizeDurationFunction } from "../normalize-duration/normalize-duration.js";
import { parseLocaleDate as parseLocaleDateFunction } from "../parse-locale-date/parse-locale-date.js";
import { parseTimeOfDay as parseTimeOfDayFunction } from "../parse-time-of-day/parse-time-of-day.js";
import { parseUTCOffset as parseUTCOffsetFunction } from "../parse-utc-offset/parse-utc-offset.js";
import { getFiscalYear as getFiscalYearFunction } from "../get-fiscal-year/get-fiscal-year.js";
import { getFiscalQuarter as getFiscalQuarterFunction } from "../get-fiscal-quarter/get-fiscal-quarter.js";
import { getFiscalYearInterval as getFiscalYearIntervalFunction } from "../get-fiscal-year-interval/get-fiscal-year-interval.js";
import { getLocaleDatePattern as getLocaleDatePatternFunction } from "../get-locale-date-pattern/get-locale-date-pattern.js";
import { getLocaleHourCycle as getLocaleHourCycleFunction } from "../get-locale-hour-cycle/get-locale-hour-cycle.js";
import { getLocaleWeekInfo as getLocaleWeekInfoFunction } from "../get-locale-week-info/get-locale-week-info.js";
import { getMonthNames as getMonthNamesFunction } from "../get-month-names/get-month-names.js";
import { createMonthCalendarGrid as createMonthCalendarGridFunction } from "../create-month-calendar-grid/create-month-calendar-grid.js";
import { formatISODate as formatISODateFunction } from "../format-iso-date/format-iso-date.js";
import { formatISODateTime as formatISODateTimeFunction } from "../format-iso-date-time/format-iso-date-time.js";
import { fromJulianDate as fromJulianDateFunction } from "../from-julian-date/from-julian-date.js";
import { fromUnixSeconds as fromUnixSecondsFunction } from "../from-unix-seconds/from-unix-seconds.js";
import { parseDateWithPattern as parseDateWithPatternFunction } from "../parse-date-with-pattern/parse-date-with-pattern.js";
import { parseISODate as parseISODateFunction } from "../parse-iso-date/parse-iso-date.js";
import { parseISODateTime as parseISODateTimeFunction } from "../parse-iso-date-time/parse-iso-date-time.js";
import { reviveISODateTimes as reviveISODateTimesFunction } from "../revive-iso-date-times/revive-iso-date-times.js";
import { toJulianDate as toJulianDateFunction } from "../to-julian-date/to-julian-date.js";
import { toTemporalInstant as toTemporalInstantFunction } from "../to-temporal-instant/to-temporal-instant.js";
import { toUnixSeconds as toUnixSecondsFunction } from "../to-unix-seconds/to-unix-seconds.js";
import { formatDate as formatDateFunction } from "../format-date/format-date.js";
import { formatDateRange as formatDateRangeFunction } from "../format-date-range/format-date-range.js";
import { formatTimeOfDay as formatTimeOfDayFunction } from "../format-time-of-day/format-time-of-day.js";
import { formatTimeZoneName as formatTimeZoneNameFunction } from "../format-time-zone-name/format-time-zone-name.js";
import { formatDateWithStyle as formatDateWithStyleFunction } from "../format-date-with-style/format-date-with-style.js";
import { formatUTCOffset as formatUTCOffsetFunction } from "../format-utc-offset/format-utc-offset.js";
import { formatRelativeCalendarDay as formatRelativeCalendarDayFunction } from "../format-relative-calendar-day/format-relative-calendar-day.js";
import { formatRelativeTime as formatRelativeTimeFunction } from "../format-relative-time/format-relative-time.js";
import { getRelativeTimeParts as getRelativeTimePartsFunction } from "../get-relative-time-parts/get-relative-time-parts.js";
import { formatDuration as formatDurationFunction } from "../format-duration/format-duration.js";
import { formatDurationAsClock as formatDurationAsClockFunction } from "../format-duration-as-clock/format-duration-as-clock.js";
import { formatDurationCompact as formatDurationCompactFunction } from "../format-duration-compact/format-duration-compact.js";
import { formatISODuration as formatISODurationFunction } from "../format-iso-duration/format-iso-duration.js";
import { isValidDuration as isValidDurationFunction } from "../is-valid-duration/is-valid-duration.js";
import { parseDurationText as parseDurationTextFunction } from "../parse-duration-text/parse-duration-text.js";
import { parseISODuration as parseISODurationFunction } from "../parse-iso-duration/parse-iso-duration.js";
import { formatHTTPDate as formatHTTPDateFunction } from "../format-http-date/format-http-date.js";
import { parseHTTPDate as parseHTTPDateFunction } from "../parse-http-date/parse-http-date.js";
import { toExcelSerialDate as toExcelSerialDateFunction } from "../to-excel-serial-date/to-excel-serial-date.js";
import { fromExcelSerialDate as fromExcelSerialDateFunction } from "../from-excel-serial-date/from-excel-serial-date.js";
import { fromTemporal as fromTemporalFunction } from "../from-temporal/from-temporal.js";
import { formatRFC2822Date as formatRFC2822DateFunction } from "../format-rfc2822-date/format-rfc2822-date.js";
import { parseRFC2822Date as parseRFC2822DateFunction } from "../parse-rfc2822-date/parse-rfc2822-date.js";

import type { IsHolidayArgumentsType } from "../is-holiday/is-holiday.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { DateTimeInstanceType } from "./create-date-time.type.js";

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
    return {
        addBusinessDays(addBusinessDaysArguments) {
            return addBusinessDaysFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: addBusinessDaysArguments,
                }) as Parameters<typeof addBusinessDaysFunction>[0],
            );
        },

        addBusinessHours(addBusinessHoursArguments) {
            return addBusinessHoursFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: addBusinessHoursArguments,
                }) as Parameters<typeof addBusinessHoursFunction>[0],
            );
        },

        addDurations(addDurationsArguments) {
            return addDurationsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: addDurationsArguments,
                }) as Parameters<typeof addDurationsFunction>[0],
            );
        },

        addToTimeOfDay(addToTimeOfDayArguments) {
            return addToTimeOfDayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: addToTimeOfDayArguments,
                }) as Parameters<typeof addToTimeOfDayFunction>[0],
            );
        },

        addDuration(addDurationArguments) {
            return addDurationFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: addDurationArguments,
                }) as Parameters<typeof addDurationFunction>[0],
            );
        },

        clampDate(clampDateArguments) {
            return clampDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: clampDateArguments,
                }) as Parameters<typeof clampDateFunction>[0],
            );
        },

        differenceInBusinessDays(differenceInBusinessDaysArguments) {
            return differenceInBusinessDaysFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: differenceInBusinessDaysArguments,
                }) as Parameters<typeof differenceInBusinessDaysFunction>[0],
            );
        },

        differenceInBusinessHours(differenceInBusinessHoursArguments) {
            return differenceInBusinessHoursFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: differenceInBusinessHoursArguments,
                }) as Parameters<typeof differenceInBusinessHoursFunction>[0],
            );
        },

        changeTimeZoneKeepingWallTime(changeTimeZoneKeepingWallTimeArguments) {
            return changeTimeZoneKeepingWallTimeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: changeTimeZoneKeepingWallTimeArguments,
                }) as Parameters<
                    typeof changeTimeZoneKeepingWallTimeFunction
                >[0],
            );
        },

        compareDates(compareDatesArguments) {
            return compareDatesFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: compareDatesArguments,
                }) as Parameters<typeof compareDatesFunction>[0],
            );
        },

        compareDurations(compareDurationsArguments) {
            return compareDurationsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: compareDurationsArguments,
                }) as Parameters<typeof compareDurationsFunction>[0],
            );
        },

        compareTimesOfDay(compareTimesOfDayArguments) {
            return compareTimesOfDayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: compareTimesOfDayArguments,
                }) as Parameters<typeof compareTimesOfDayFunction>[0],
            );
        },

        createDate(createDateArguments) {
            return createDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: createDateArguments,
                }) as Parameters<typeof createDateFunction>[0],
            );
        },

        createHolidayPredicate(createHolidayPredicateArguments) {
            return createHolidayPredicateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: createHolidayPredicateArguments,
                }) as Parameters<typeof createHolidayPredicateFunction>[0],
            );
        },

        createInterval(createIntervalArguments) {
            return createIntervalFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: createIntervalArguments,
                }) as Parameters<typeof createIntervalFunction>[0],
            );
        },

        divideInterval(divideIntervalArguments) {
            return divideIntervalFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: divideIntervalArguments,
                }) as Parameters<typeof divideIntervalFunction>[0],
            );
        },

        getIntervalDuration(getIntervalDurationArguments) {
            return getIntervalDurationFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getIntervalDurationArguments,
                }) as Parameters<typeof getIntervalDurationFunction>[0],
            );
        },

        getIntervalGaps(getIntervalGapsArguments) {
            return getIntervalGapsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getIntervalGapsArguments,
                }) as Parameters<typeof getIntervalGapsFunction>[0],
            );
        },

        doIntervalsOverlap(doIntervalsOverlapArguments) {
            return doIntervalsOverlapFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: doIntervalsOverlapArguments,
                }) as Parameters<typeof doIntervalsOverlapFunction>[0],
            );
        },

        getIntervalIntersection(getIntervalIntersectionArguments) {
            return getIntervalIntersectionFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getIntervalIntersectionArguments,
                }) as Parameters<typeof getIntervalIntersectionFunction>[0],
            );
        },

        isValidInterval(value, isValidIntervalOptions) {
            return isValidIntervalFunction(
                value,
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isValidIntervalOptions ?? {},
                }) as Parameters<typeof isValidIntervalFunction>[1],
            );
        },

        isTimeOfDayInRange(isTimeOfDayInRangeArguments) {
            return isTimeOfDayInRangeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isTimeOfDayInRangeArguments,
                }) as Parameters<typeof isTimeOfDayInRangeFunction>[0],
            );
        },

        isWithinInterval(isWithinIntervalArguments) {
            return isWithinIntervalFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isWithinIntervalArguments,
                }) as Parameters<typeof isWithinIntervalFunction>[0],
            );
        },

        listDatesInInterval(listDatesInIntervalArguments) {
            return listDatesInIntervalFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: listDatesInIntervalArguments,
                }) as Parameters<typeof listDatesInIntervalFunction>[0],
            );
        },

        matchesDatePattern(matchesDatePatternArguments) {
            return matchesDatePatternFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: matchesDatePatternArguments,
                }) as Parameters<typeof matchesDatePatternFunction>[0],
            );
        },

        mergeIntervals(mergeIntervalsArguments) {
            return mergeIntervalsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: mergeIntervalsArguments,
                }) as Parameters<typeof mergeIntervalsFunction>[0],
            );
        },

        splitInterval(splitIntervalArguments) {
            return splitIntervalFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: splitIntervalArguments,
                }) as Parameters<typeof splitIntervalFunction>[0],
            );
        },

        subtractIntervals(subtractIntervalsArguments) {
            return subtractIntervalsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: subtractIntervalsArguments,
                }) as Parameters<typeof subtractIntervalsFunction>[0],
            );
        },

        endOfUnit(endOfUnitArguments) {
            return endOfUnitFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: endOfUnitArguments,
                }) as Parameters<typeof endOfUnitFunction>[0],
            );
        },

        findAvailableSlots(findAvailableSlotsArguments) {
            return findAvailableSlotsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: findAvailableSlotsArguments,
                }) as Parameters<typeof findAvailableSlotsFunction>[0],
            );
        },

        findClosestDate(findClosestDateArguments) {
            return findClosestDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: findClosestDateArguments,
                }) as Parameters<typeof findClosestDateFunction>[0],
            );
        },

        findClosestDateIndex(findClosestDateIndexArguments) {
            return findClosestDateIndexFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: findClosestDateIndexArguments,
                }) as Parameters<typeof findClosestDateIndexFunction>[0],
            );
        },

        getDateParts(getDatePartsArguments) {
            return getDatePartsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getDatePartsArguments,
                }) as Parameters<typeof getDatePartsFunction>[0],
            );
        },

        getEasterSunday(getEasterSundayArguments) {
            return getEasterSundayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getEasterSundayArguments,
                }) as Parameters<typeof getEasterSundayFunction>[0],
            );
        },

        getHoliday(getHolidayArguments) {
            return getHolidayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getHolidayArguments,
                }) as Parameters<typeof getHolidayFunction>[0],
            );
        },

        getHolidaysInYear(getHolidaysInYearArguments) {
            return getHolidaysInYearFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getHolidaysInYearArguments,
                }) as Parameters<typeof getHolidaysInYearFunction>[0],
            );
        },

        getObservedDate(getObservedDateArguments) {
            return getObservedDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getObservedDateArguments,
                }) as Parameters<typeof getObservedDateFunction>[0],
            );
        },

        getDaysInMonth(getDaysInMonthArguments) {
            return getDaysInMonthFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getDaysInMonthArguments,
                }) as Parameters<typeof getDaysInMonthFunction>[0],
            );
        },

        getDaysInYear: getDaysInYearFunction,

        getEarliestDate(getEarliestDateArguments) {
            return getEarliestDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getEarliestDateArguments,
                }) as Parameters<typeof getEarliestDateFunction>[0],
            );
        },

        getLatestDate(getLatestDateArguments) {
            return getLatestDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getLatestDateArguments,
                }) as Parameters<typeof getLatestDateFunction>[0],
            );
        },

        getLocalTimeZone: getLocalTimeZoneFunction,

        getNextBusinessDay(getNextBusinessDayArguments) {
            return getNextBusinessDayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getNextBusinessDayArguments,
                }) as Parameters<typeof getNextBusinessDayFunction>[0],
            );
        },

        getNextBusinessHoursStart(getNextBusinessHoursStartArguments) {
            return getNextBusinessHoursStartFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getNextBusinessHoursStartArguments,
                }) as Parameters<typeof getNextBusinessHoursStartFunction>[0],
            );
        },

        getPreviousBusinessDay(getPreviousBusinessDayArguments) {
            return getPreviousBusinessDayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getPreviousBusinessDayArguments,
                }) as Parameters<typeof getPreviousBusinessDayFunction>[0],
            );
        },

        getNextClosingTime(getNextClosingTimeArguments) {
            return getNextClosingTimeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getNextClosingTimeArguments,
                }) as Parameters<typeof getNextClosingTimeFunction>[0],
            );
        },

        getNextOpeningTime(getNextOpeningTimeArguments) {
            return getNextOpeningTimeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getNextOpeningTimeArguments,
                }) as Parameters<typeof getNextOpeningTimeFunction>[0],
            );
        },

        getNextTimeZoneTransition(getNextTimeZoneTransitionArguments) {
            return getNextTimeZoneTransitionFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getNextTimeZoneTransitionArguments,
                }) as Parameters<typeof getNextTimeZoneTransitionFunction>[0],
            );
        },

        getPreviousTimeZoneTransition(getPreviousTimeZoneTransitionArguments) {
            return getPreviousTimeZoneTransitionFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getPreviousTimeZoneTransitionArguments,
                }) as Parameters<
                    typeof getPreviousTimeZoneTransitionFunction
                >[0],
            );
        },

        getTimeZoneTransitions(getTimeZoneTransitionsArguments) {
            return getTimeZoneTransitionsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getTimeZoneTransitionsArguments,
                }) as Parameters<typeof getTimeZoneTransitionsFunction>[0],
            );
        },

        getWallTimeStatus(getWallTimeStatusArguments) {
            return getWallTimeStatusFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getWallTimeStatusArguments,
                }) as Parameters<typeof getWallTimeStatusFunction>[0],
            );
        },

        getNextWeekday: getNextWeekdayFunction,

        getNthWeekdayOfMonth(getNthWeekdayOfMonthArguments) {
            return getNthWeekdayOfMonthFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getNthWeekdayOfMonthArguments,
                }) as Parameters<typeof getNthWeekdayOfMonthFunction>[0],
            );
        },

        getPreviousWeekday: getPreviousWeekdayFunction,

        getTimeZoneDifference(getTimeZoneDifferenceArguments) {
            return getTimeZoneDifferenceFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getTimeZoneDifferenceArguments,
                }) as Parameters<typeof getTimeZoneDifferenceFunction>[0],
            );
        },

        getUTCOffset(getUTCOffsetArguments) {
            return getUTCOffsetFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getUTCOffsetArguments,
                }) as Parameters<typeof getUTCOffsetFunction>[0],
            );
        },

        isAfter(isAfterArguments) {
            return isAfterFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isAfterArguments,
                }) as Parameters<typeof isAfterFunction>[0],
            );
        },

        isBusinessDay(isBusinessDayArguments) {
            return isBusinessDayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isBusinessDayArguments,
                }) as Parameters<typeof isBusinessDayFunction>[0],
            );
        },

        isWithinBusinessHours(isWithinBusinessHoursArguments) {
            return isWithinBusinessHoursFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isWithinBusinessHoursArguments,
                }) as Parameters<typeof isWithinBusinessHoursFunction>[0],
            );
        },

        listBusinessDaysInInterval(listBusinessDaysInIntervalArguments) {
            return listBusinessDaysInIntervalFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: listBusinessDaysInIntervalArguments,
                }) as Parameters<typeof listBusinessDaysInIntervalFunction>[0],
            );
        },

        isBefore(isBeforeArguments) {
            return isBeforeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isBeforeArguments,
                }) as Parameters<typeof isBeforeFunction>[0],
            );
        },

        isBetween(isBetweenArguments) {
            return isBetweenFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isBetweenArguments,
                }) as Parameters<typeof isBetweenFunction>[0],
            );
        },

        isDate: isDateFunction,

        isDaylightSavingTime(isDaylightSavingTimeArguments) {
            return isDaylightSavingTimeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isDaylightSavingTimeArguments,
                }) as Parameters<typeof isDaylightSavingTimeFunction>[0],
            );
        },

        isHoliday: ((
            dateOrArguments:
                | DateInputType
                | WithConfigType<IsHolidayArgumentsType, Config>
                | (WithConfigType<IsHolidayArgumentsType, Config> & {
                      includeName: true;
                  }),
        ) => {
            if (
                typeof dateOrArguments === "object" &&
                dateOrArguments !== null &&
                !(dateOrArguments instanceof Date) &&
                "date" in dateOrArguments
            ) {
                return isHolidayFunction(
                    applyDateTimeConfig({
                        config: frozen,
                        callArguments: dateOrArguments,
                    }) as Parameters<typeof isHolidayFunction>[0],
                );
            }

            return isHolidayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: {
                        date: dateOrArguments,
                    },
                }) as Parameters<typeof isHolidayFunction>[0],
            );
        }) as DateTimeInstanceType<Config>["isHoliday"],

        isLeapYear: isLeapYearFunction,

        isOpenAt(isOpenAtArguments) {
            return isOpenAtFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isOpenAtArguments,
                }) as Parameters<typeof isOpenAtFunction>[0],
            );
        },

        isSameInstant(isSameInstantArguments) {
            return isSameInstantFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isSameInstantArguments,
                }) as Parameters<typeof isSameInstantFunction>[0],
            );
        },

        isSameUnit(isSameUnitArguments) {
            return isSameUnitFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isSameUnitArguments,
                }) as Parameters<typeof isSameUnitFunction>[0],
            );
        },

        isValidDate: isValidDateFunction,

        isValidTimeZone: isValidTimeZoneFunction,

        removeDuplicateDates(removeDuplicateDatesArguments) {
            return removeDuplicateDatesFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: removeDuplicateDatesArguments,
                }) as Parameters<typeof removeDuplicateDatesFunction>[0],
            );
        },

        roundDuration(roundDurationArguments) {
            return roundDurationFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: roundDurationArguments,
                }) as Parameters<typeof roundDurationFunction>[0],
            );
        },

        roundToUnit(roundToUnitArguments) {
            return roundToUnitFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: roundToUnitArguments,
                }) as Parameters<typeof roundToUnitFunction>[0],
            );
        },

        setDateParts(setDatePartsArguments) {
            return setDatePartsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: setDatePartsArguments,
                }) as Parameters<typeof setDatePartsFunction>[0],
            );
        },

        sortDates(sortDatesArguments) {
            return sortDatesFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: sortDatesArguments,
                }) as Parameters<typeof sortDatesFunction>[0],
            );
        },

        startOfUnit(startOfUnitArguments) {
            return startOfUnitFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: startOfUnitArguments,
                }) as Parameters<typeof startOfUnitFunction>[0],
            );
        },

        subtractDuration(subtractDurationArguments) {
            return subtractDurationFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: subtractDurationArguments,
                }) as Parameters<typeof subtractDurationFunction>[0],
            );
        },

        toDate(toDateArguments) {
            return toDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: toDateArguments,
                }) as Parameters<typeof toDateFunction>[0],
            );
        },

        differenceInUnit(differenceInUnitArguments) {
            return differenceInUnitFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: differenceInUnitArguments,
                }) as Parameters<typeof differenceInUnitFunction>[0],
            );
        },

        durationToMilliseconds(durationToMillisecondsArguments) {
            return durationToMillisecondsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: durationToMillisecondsArguments,
                }) as Parameters<typeof durationToMillisecondsFunction>[0],
            );
        },

        differenceInCalendarUnit(differenceInCalendarUnitArguments) {
            return differenceInCalendarUnitFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: differenceInCalendarUnitArguments,
                }) as Parameters<typeof differenceInCalendarUnitFunction>[0],
            );
        },

        differenceAsDuration(differenceAsDurationArguments) {
            return differenceAsDurationFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: differenceAsDurationArguments,
                }) as Parameters<typeof differenceAsDurationFunction>[0],
            );
        },

        getAge(getAgeArguments) {
            return getAgeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getAgeArguments,
                }) as Parameters<typeof getAgeFunction>[0],
            );
        },

        getAgeAsDuration: getAgeAsDurationFunction,

        getNextAnniversary(getNextAnniversaryArguments) {
            return getNextAnniversaryFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getNextAnniversaryArguments,
                }) as Parameters<typeof getNextAnniversaryFunction>[0],
            );
        },

        getCountdownParts(getCountdownPartsArguments) {
            return getCountdownPartsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getCountdownPartsArguments,
                }) as Parameters<typeof getCountdownPartsFunction>[0],
            );
        },

        isToday(isTodayArguments) {
            return isTodayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isTodayArguments,
                }) as Parameters<typeof isTodayFunction>[0],
            );
        },

        isTomorrow(isTomorrowArguments) {
            return isTomorrowFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isTomorrowArguments,
                }) as Parameters<typeof isTomorrowFunction>[0],
            );
        },

        isYesterday(isYesterdayArguments) {
            return isYesterdayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isYesterdayArguments,
                }) as Parameters<typeof isYesterdayFunction>[0],
            );
        },

        isPast(isPastArguments) {
            return isPastFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isPastArguments,
                }) as Parameters<typeof isPastFunction>[0],
            );
        },

        isFuture(isFutureArguments) {
            return isFutureFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isFutureArguments,
                }) as Parameters<typeof isFutureFunction>[0],
            );
        },

        isWeekend(isWeekendArguments) {
            return isWeekendFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isWeekendArguments,
                }) as Parameters<typeof isWeekendFunction>[0],
            );
        },

        isWithinNext(isWithinNextArguments) {
            return isWithinNextFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isWithinNextArguments,
                }) as Parameters<typeof isWithinNextFunction>[0],
            );
        },

        isWithinLast(isWithinLastArguments) {
            return isWithinLastFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: isWithinLastArguments,
                }) as Parameters<typeof isWithinLastFunction>[0],
            );
        },

        getMillisecondsUntilNextUnit(getMillisecondsUntilNextUnitArguments) {
            return getMillisecondsUntilNextUnitFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getMillisecondsUntilNextUnitArguments,
                }) as Parameters<
                    typeof getMillisecondsUntilNextUnitFunction
                >[0],
            );
        },

        getDayOfYear(getDayOfYearArguments) {
            return getDayOfYearFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getDayOfYearArguments,
                }) as Parameters<typeof getDayOfYearFunction>[0],
            );
        },

        getISOWeek(getISOWeekArguments) {
            return getISOWeekFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getISOWeekArguments,
                }) as Parameters<typeof getISOWeekFunction>[0],
            );
        },

        getISOWeekYear(getISOWeekYearArguments) {
            return getISOWeekYearFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getISOWeekYearArguments,
                }) as Parameters<typeof getISOWeekYearFunction>[0],
            );
        },

        getISOWeeksInYear: getISOWeeksInYearFunction,

        getWeekOfYear(getWeekOfYearArguments) {
            return getWeekOfYearFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getWeekOfYearArguments,
                }) as Parameters<typeof getWeekOfYearFunction>[0],
            );
        },

        getWeekOfMonth(getWeekOfMonthArguments) {
            return getWeekOfMonthFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getWeekOfMonthArguments,
                }) as Parameters<typeof getWeekOfMonthFunction>[0],
            );
        },

        getWeekdayNames: getWeekdayNamesFunction,

        getQuarter(getQuarterArguments) {
            return getQuarterFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getQuarterArguments,
                }) as Parameters<typeof getQuarterFunction>[0],
            );
        },

        getSeason(getSeasonArguments) {
            return getSeasonFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getSeasonArguments,
                }) as Parameters<typeof getSeasonFunction>[0],
            );
        },

        getTimeOfDay(getTimeOfDayArguments) {
            return getTimeOfDayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getTimeOfDayArguments,
                }) as Parameters<typeof getTimeOfDayFunction>[0],
            );
        },

        listTimeZones: listTimeZonesFunction,

        millisecondsToDuration(millisecondsToDurationArguments) {
            return millisecondsToDurationFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: millisecondsToDurationArguments,
                }) as Parameters<typeof millisecondsToDurationFunction>[0],
            );
        },

        negateDuration: negateDurationFunction,

        normalizeDuration(normalizeDurationArguments) {
            return normalizeDurationFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: normalizeDurationArguments,
                }) as Parameters<typeof normalizeDurationFunction>[0],
            );
        },

        parseLocaleDate(parseLocaleDateArguments) {
            return parseLocaleDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: parseLocaleDateArguments,
                }) as Parameters<typeof parseLocaleDateFunction>[0],
            );
        },

        parseTimeOfDay: parseTimeOfDayFunction,

        parseUTCOffset: parseUTCOffsetFunction,

        getFiscalYear: getFiscalYearFunction,

        getFiscalQuarter: getFiscalQuarterFunction,

        getFiscalYearInterval: getFiscalYearIntervalFunction,

        getLocaleDatePattern(getLocaleDatePatternArguments) {
            return getLocaleDatePatternFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getLocaleDatePatternArguments,
                }) as Parameters<typeof getLocaleDatePatternFunction>[0],
            );
        },

        getLocaleHourCycle(locale) {
            const configured =
                typeof frozen.locale === "string" ? frozen.locale : undefined;
            return getLocaleHourCycleFunction(locale ?? configured);
        },

        getLocaleWeekInfo(locale) {
            const configured =
                typeof frozen.locale === "string" ? frozen.locale : undefined;
            return getLocaleWeekInfoFunction(locale ?? configured);
        },

        getMonthNames: getMonthNamesFunction,

        createMonthCalendarGrid(createMonthCalendarGridArguments) {
            return createMonthCalendarGridFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: createMonthCalendarGridArguments,
                }) as Parameters<typeof createMonthCalendarGridFunction>[0],
            );
        },

        formatISODate(formatISODateArguments) {
            return formatISODateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatISODateArguments,
                }) as Parameters<typeof formatISODateFunction>[0],
            );
        },

        formatISODateTime(formatISODateTimeArguments) {
            return formatISODateTimeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatISODateTimeArguments,
                }) as Parameters<typeof formatISODateTimeFunction>[0],
            );
        },

        fromJulianDate: fromJulianDateFunction,

        fromUnixSeconds: fromUnixSecondsFunction,

        parseDateWithPattern(parseDateWithPatternArguments) {
            return parseDateWithPatternFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: parseDateWithPatternArguments,
                }) as Parameters<typeof parseDateWithPatternFunction>[0],
            );
        },

        parseISODate(parseISODateArguments) {
            return parseISODateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: parseISODateArguments,
                }) as Parameters<typeof parseISODateFunction>[0],
            );
        },

        parseISODateTime(parseISODateTimeArguments) {
            return parseISODateTimeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: parseISODateTimeArguments,
                }) as Parameters<typeof parseISODateTimeFunction>[0],
            );
        },

        reviveISODateTimes: reviveISODateTimesFunction,

        toJulianDate: toJulianDateFunction,

        toTemporalInstant: toTemporalInstantFunction,

        toUnixSeconds: toUnixSecondsFunction,

        formatDate(formatDateArguments) {
            return formatDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatDateArguments,
                    extras: {
                        pattern: true,
                    },
                }) as Parameters<typeof formatDateFunction>[0],
            );
        },

        formatDateRange(formatDateRangeArguments) {
            return formatDateRangeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatDateRangeArguments,
                }) as Parameters<typeof formatDateRangeFunction>[0],
            );
        },

        formatTimeOfDay(formatTimeOfDayArguments) {
            return formatTimeOfDayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatTimeOfDayArguments,
                }) as Parameters<typeof formatTimeOfDayFunction>[0],
            );
        },

        formatTimeZoneName(formatTimeZoneNameArguments) {
            return formatTimeZoneNameFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatTimeZoneNameArguments,
                }) as Parameters<typeof formatTimeZoneNameFunction>[0],
            );
        },

        formatDateWithStyle(formatDateWithStyleArguments) {
            return formatDateWithStyleFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatDateWithStyleArguments,
                }) as Parameters<typeof formatDateWithStyleFunction>[0],
            );
        },

        formatUTCOffset(formatUTCOffsetArguments) {
            return formatUTCOffsetFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatUTCOffsetArguments,
                }) as Parameters<typeof formatUTCOffsetFunction>[0],
            );
        },

        formatRelativeCalendarDay(formatRelativeCalendarDayArguments) {
            return formatRelativeCalendarDayFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatRelativeCalendarDayArguments,
                    extras: {
                        style: true,
                    },
                }) as Parameters<typeof formatRelativeCalendarDayFunction>[0],
            );
        },

        formatRelativeTime(formatRelativeTimeArguments) {
            return formatRelativeTimeFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatRelativeTimeArguments,
                    extras: {
                        style: true,
                    },
                }) as Parameters<typeof formatRelativeTimeFunction>[0],
            );
        },

        getRelativeTimeParts(getRelativeTimePartsArguments) {
            return getRelativeTimePartsFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: getRelativeTimePartsArguments,
                    extras: {
                        style: true,
                    },
                }) as Parameters<typeof getRelativeTimePartsFunction>[0],
            );
        },

        formatDuration(formatDurationArguments) {
            return formatDurationFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatDurationArguments,
                }) as Parameters<typeof formatDurationFunction>[0],
            );
        },

        formatDurationAsClock(formatDurationAsClockArguments) {
            return formatDurationAsClockFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatDurationAsClockArguments,
                }) as Parameters<typeof formatDurationAsClockFunction>[0],
            );
        },

        formatDurationCompact(formatDurationCompactArguments) {
            return formatDurationCompactFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatDurationCompactArguments,
                }) as Parameters<typeof formatDurationCompactFunction>[0],
            );
        },

        formatISODuration: formatISODurationFunction,

        isValidDuration: isValidDurationFunction,

        parseDurationText: parseDurationTextFunction,

        parseISODuration: parseISODurationFunction,

        formatHTTPDate: formatHTTPDateFunction,

        parseHTTPDate: parseHTTPDateFunction,

        toExcelSerialDate(toExcelSerialDateArguments) {
            return toExcelSerialDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: toExcelSerialDateArguments,
                }) as Parameters<typeof toExcelSerialDateFunction>[0],
            );
        },

        fromExcelSerialDate(fromExcelSerialDateArguments) {
            return fromExcelSerialDateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: fromExcelSerialDateArguments,
                }) as Parameters<typeof fromExcelSerialDateFunction>[0],
            );
        },

        fromTemporal: fromTemporalFunction,

        formatRFC2822Date(formatRFC2822DateArguments) {
            return formatRFC2822DateFunction(
                applyDateTimeConfig({
                    config: frozen,
                    callArguments: formatRFC2822DateArguments,
                }) as Parameters<typeof formatRFC2822DateFunction>[0],
            );
        },

        parseRFC2822Date: parseRFC2822DateFunction,
    };
}
