import { describe, expect, it } from "vitest";
import * as dateTimeTopic from "./topics/date-time.topic.js";
import {
    getEasterSunday,
    getHoliday,
    getHolidaysInYear,
    getObservedDate,
    isHoliday,
} from "./topics/holiday.topic.js";

/**
 * The input sweep: every function of the date-time and holiday topics is
 * called with one ordinary argument and with the awkward values its types
 * allow. A call may only return. Any throw fails, and every argument is
 * frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const sweptFunctions = {
    ...dateTimeTopic,
    getEasterSunday,
    getHoliday,
    getHolidaysInYear,
    getObservedDate,
    isHoliday,
};

const date = "2026-11-26T12:00:00Z";
const later = "2026-11-27T12:00:00Z";
const interval = { start: new Date(0), end: new Date(10) };
const time = { hour: 9, minute: 0, second: 0, millisecond: 0 };
const rule = {
    start: new Date("2026-11-26T09:00:00Z"),
    frequency: "daily" as const,
};
const weeklyHours = { hours: { 1: [{ start: "09:00", end: "17:00" }] } };

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    addBusinessDays: { date, amount: 1, timeZone: "UTC" },
    addBusinessHours: { date, duration: { hours: 1 }, timeZone: "UTC" },
    addDuration: { date, duration: { hours: 1 }, timeZone: "UTC" },
    addDurations: { first: { hours: 1 }, second: { minutes: 30 } },
    addToTimeOfDay: { time, duration: { hours: 1 } },
    assignIntervalLanes: { intervals: [interval] },
    bucketDatesByUnit: {
        dates: [date, later],
        unit: "day",
        timeZone: "UTC",
        interval: { start: date, end: later },
    },
    changeTimeZoneKeepingWallTime: {
        date,
        fromTimeZone: "UTC",
        toTimeZone: "Asia/Kolkata",
    },
    clampDate: { date, start: date, end: later },
    compareDates: { first: date, second: later },
    compareDurations: { first: { hours: 1 }, second: { minutes: 30 } },
    compareTimesOfDay: { first: time, second: { ...time, hour: 10 } },
    convertToTimeZone: {
        date,
        timeZone: "Asia/Kolkata",
        fromTimeZone: "UTC",
    },
    createCalendarLink: {
        event: { title: "Stand-up", start: date, end: later },
        provider: "google",
        timeZone: "UTC",
    },
    createDate: { year: 2026, month: 11, day: 26, timeZone: "UTC" },
    createInterval: { start: date, end: later },
    createMonthCalendarGrid: { year: 2026, month: 11, timeZone: "UTC" },
    describeCronExpression: { schedule: "0 9 * * *" },
    describeRecurrenceRule: rule,
    detectDatePattern: { texts: ["2026-11-26"], timeZone: "UTC" },
    differenceAsDuration: { later, earlier: date, timeZone: "UTC" },
    differenceInBusinessDays: { later, earlier: date, timeZone: "UTC" },
    differenceInBusinessHours: { later, earlier: date, timeZone: "UTC" },
    differenceInCalendarUnit: {
        later,
        earlier: date,
        unit: "day",
        timeZone: "UTC",
    },
    differenceInUnit: { later, earlier: date, unit: "day", timeZone: "UTC" },
    divideInterval: { interval, partCount: 2 },
    doIntervalsOverlap: { first: interval, second: interval },
    doesCronMatch: { schedule: "0 9 * * *", date, timeZone: "UTC" },
    doesIntervalContain: { outer: interval, inner: interval },
    durationToMilliseconds: {
        duration: { hours: 1 },
        relativeTo: date,
        timeZone: "UTC",
    },
    endOfUnit: { date, unit: "day", timeZone: "UTC" },
    findAvailableSlots: {
        busy: [],
        within: interval,
        slotDuration: { hours: 1 },
        timeZone: "UTC",
    },
    findClosestDate: { target: date, candidates: [date], timeZone: "UTC" },
    findClosestDateIndex: { target: date, candidates: [date], timeZone: "UTC" },
    findCommonWorkingHours: {
        participants: [{ timeZone: "UTC", schedule: weeklyHours }],
        within: interval,
        timeZone: "UTC",
    },
    findDatesInText: { text: "see you tomorrow", now: date, timeZone: "UTC" },
    findIntervalConflicts: { intervals: [interval] },
    formatDate: {
        date,
        pattern: "yyyy-MM-dd",
        timeZone: "UTC",
        locale: "en-US",
    },
    formatDuration: { duration: { hours: 1 }, locale: "en-US" },
    formatDurationAsClock: { duration: { hours: 1 } },
    formatDurationCompact: { duration: { hours: 1 } },
    formatHttpDate: date,
    formatIcsCalendar: {
        events: [
            {
                uid: "one@example.com",
                start: date,
                end: later,
            },
        ],
        now: date,
        timeZone: "UTC",
    },
    formatIsoDate: { date, timeZone: "UTC" },
    formatIsoDateTime: { date, timeZone: "UTC" },
    formatIsoDuration: { hours: 1 },
    formatOpeningHours: {
        schedule: weeklyHours,
        closedLabel: "closed",
        locale: "en-US",
    },
    formatRecurrenceRule: rule,
    formatRelativeCalendarDay: { date, now: date, timeZone: "UTC" },
    formatRelativeTime: { date, now: date, timeZone: "UTC", locale: "en-US" },
    formatRfc2822Date: { date, timeZone: "UTC" },
    formatTimeOfDay: { time, locale: "en-US" },
    formatTimeZoneName: { timeZone: "UTC", locale: "en-US" },
    formatUtcOffset: 330,
    fromExcelSerialDate: { serial: 1, timeZone: "UTC" },
    fromJulianDate: 2_460_000.5,
    getAge: { birthDate: "2000-01-01T00:00:00Z", now: date, timeZone: "UTC" },
    getAgeAsDuration: {
        birthDate: "2000-01-01T00:00:00Z",
        now: date,
        timeZone: "UTC",
    },
    getBillingPeriod: {
        anchor: date,
        date: later,
        every: { days: 1 },
        timeZone: "UTC",
    },
    getCountdownParts: { target: later, now: date, timeZone: "UTC" },
    getCountryOfTimeZone: "Asia/Kolkata",
    getDateOfIsoWeek: { year: 2026, week: 1, timeZone: "UTC" },
    getComparisonInterval: {
        interval,
        compareTo: "previousPeriod",
        timeZone: "UTC",
    },
    getDateParts: { date, timeZone: "UTC" },
    getDateStreak: {
        dates: [date],
        date,
        timeZone: "UTC",
        restDays: [6, 7],
    },
    getDayOfYear: { date, timeZone: "UTC" },
    getDaysInMonth: { year: 2026, month: 2 },
    getEarliestDate: { dates: [date], timeZone: "UTC" },
    getEasterSunday: 2026,
    getEstimatedCompletion: {
        startedAt: date,
        completed: 25,
        total: 100,
        now: later,
        timeZone: "UTC",
    },
    getFiscalQuarter: {
        date,
        fiscalYearStartMonth: 4,
        timeZone: "UTC",
    },
    getFiscalYear: { date, fiscalYearStartMonth: 4, timeZone: "UTC" },
    getFiscalYearInterval: {
        fiscalYear: 2026,
        fiscalYearStartMonth: 4,
        timeZone: "UTC",
    },
    getHoliday: {
        date,
        rules: [
            {
                name: "Christmas",
                date: { kind: "fixed", month: 12, day: 25 },
            },
        ],
        timeZone: "UTC",
    },
    getHolidaysInYear: {
        year: 2026,
        rules: [
            {
                name: "Christmas",
                date: { kind: "fixed", month: 12, day: 25 },
            },
        ],
    },
    getIntervalDuration: { interval, timeZone: "UTC" },
    getIntervalGaps: { intervals: [interval] },
    getIntervalIntersection: { first: interval, second: interval },
    getIsoWeek: { date, timeZone: "UTC" },
    getIsoWeekYear: { date, timeZone: "UTC" },
    getIsoWeeksInYear: 2026,
    getLatestDate: { dates: [date], timeZone: "UTC" },
    getLocaleDatePattern: { locale: "en-US" },
    getMillisecondsUntilNextUnit: { unit: "day", date, timeZone: "UTC" },
    getMonthNames: { locale: "en-US" },
    getNextAnniversary: { date, now: date, timeZone: "UTC" },
    getNextBusinessDay: { date, timeZone: "UTC" },
    getNextBusinessHoursStart: { date, timeZone: "UTC" },
    getNextClosingTime: { date, schedule: weeklyHours, timeZone: "UTC" },
    getNextCronRuns: {
        schedule: "0 9 * * *",
        now: date,
        timeZone: "UTC",
        count: 2,
    },
    getNextOpeningTime: { date, schedule: weeklyHours, timeZone: "UTC" },
    getNextRecurrenceOccurrence: { rule, now: date },
    getNextTimeZoneTransition: { date, timeZone: "America/New_York" },
    getNextWeekday: { date, weekday: 1, timeZone: "UTC" },
    getNthBusinessDayOfMonth: {
        date,
        occurrence: 1,
        timeZone: "UTC",
    },
    getNthWeekdayOfMonth: {
        year: 2026,
        month: 11,
        weekday: 1,
        occurrence: 1,
        timeZone: "UTC",
    },
    getObservedDate: {
        date: { year: 2026, month: 12, day: 25 },
        policy: "nearest-weekday",
    },
    getPeakOverlap: { intervals: [interval] },
    getPreviousBusinessDay: { date, timeZone: "UTC" },
    getPreviousCronRuns: {
        schedule: "0 9 * * *",
        now: date,
        timeZone: "UTC",
        count: 2,
    },
    getPreviousRecurrenceOccurrence: { rule, now: later },
    getPreviousTimeZoneTransition: { date, timeZone: "America/New_York" },
    getPreviousWeekday: { date, weekday: 1, timeZone: "UTC" },
    getProrationFactor: {
        period: { start: date, end: later },
        date,
        by: "time",
        timeZone: "UTC",
    },
    getQuarter: { date, timeZone: "UTC" },
    getRelativeDateGroup: { date, now: date, timeZone: "UTC" },
    getRelativeTimeParts: { date, now: date, timeZone: "UTC" },
    getRotationMember: {
        members: ["Ada", "Grace"],
        start: date,
        every: { days: 1 },
        date: later,
        timeZone: "UTC",
    },
    getSeason: { date, timeZone: "UTC" },
    getTimeOfDay: { date, timeZone: "UTC" },
    getTimeZoneDifference: {
        firstTimeZone: "UTC",
        secondTimeZone: "Asia/Kolkata",
        at: date,
    },
    getTimeZoneTransitions: { interval, timeZone: "America/New_York" },
    getTimeZonesOfCountry: "IN",
    getUtcOffset: { date, timeZone: "UTC" },
    getWallTimeStatus: {
        parts: { year: 2026, month: 11, day: 26, hour: 9 },
        timeZone: "UTC",
    },
    getWeekOfMonth: { date, timeZone: "UTC" },
    getWeekOfYear: { date, timeZone: "UTC" },
    getWeekYear: { date, timeZone: "UTC" },
    getWeekdayNames: { locale: "en-US" },
    isBetween: { date, start: date, end: later, timeZone: "UTC" },
    isBusinessDay: { date, timeZone: "UTC" },
    isDaylightSavingTime: { date, timeZone: "America/New_York" },
    isHoliday: { date, holidays: ["2026-01-26"], timeZone: "UTC" },
    isLeapYear: 2024,
    isOpenAt: { date, schedule: weeklyHours, timeZone: "UTC" },
    isSameUnit: { first: date, second: later, unit: "day", timeZone: "UTC" },
    isTimeOfDayInRange: {
        time,
        range: { start: "09:00", end: "17:00" },
    },
    isToday: { date, now: date, timeZone: "UTC" },
    isTomorrow: { date, now: date, timeZone: "UTC" },
    isValidCronExpression: "0 9 * * *",
    isValidDate: date,
    isValidDuration: { hours: 1 },
    isValidInterval: interval,
    isValidRecurrenceRule: "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;COUNT=2",
    isValidTimeZone: "UTC",
    isWeekend: { date, timeZone: "UTC" },
    isWithinBusinessHours: { date, timeZone: "UTC" },
    isWithinInterval: { date, interval },
    isWithinLast: { date, duration: { hours: 1 }, now: date, timeZone: "UTC" },
    isWithinNext: { date, duration: { hours: 1 }, now: date, timeZone: "UTC" },
    isYesterday: { date, now: date, timeZone: "UTC" },
    listBusinessDaysInInterval: {
        start: date,
        end: later,
        timeZone: "UTC",
    },
    listDatesInInterval: {
        start: date,
        end: later,
        step: { hours: 6 },
        timeZone: "UTC",
    },
    listTimeZones: undefined,
    normalizeTimeZone: "Asia/Calcutta",
    listRecurrenceOccurrences: {
        rule,
        start: date,
        end: later,
        limit: 10,
    },
    matchesDatePattern: {
        value: "2026-11-26",
        pattern: "yyyy-MM-dd",
        timeZone: "UTC",
    },
    mergeIntervals: { intervals: [interval] },
    millisecondsToDuration: 3_661_000,
    negateDuration: { hours: 1 },
    normalizeDuration: {
        duration: { hours: 1 },
        relativeTo: date,
        timeZone: "UTC",
    },
    parseCronExpression: "0 9 * * *",
    parseDateWithPattern: {
        value: "2026-11-26",
        pattern: "yyyy-MM-dd",
        timeZone: "UTC",
    },
    parseDurationText: "1h",
    parseHttpDate: "Thu, 26 Nov 2026 12:00:00 GMT",
    parseIcsCalendar: {
        value: "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:one@example.com\r\nDTSTART:20261126T090000Z\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n",
        timeZone: "UTC",
    },
    parseIsoDate: { value: "2026-11-26", timeZone: "UTC" },
    parseIsoDateTime: "2026-11-26T12:00:00Z",
    parseIsoDuration: "PT1H",
    parseLocaleDate: {
        value: "11/26/2026",
        locale: "en-US",
        timeZone: "UTC",
    },
    parseNaturalDate: { text: "tomorrow", now: date, timeZone: "UTC" },
    parseNaturalDateRange: { text: "tomorrow", now: date, timeZone: "UTC" },
    parseRecurrenceRule: "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;COUNT=2",
    parseRfc2822Date: "Thu, 26 Nov 2026 12:00:00 +0000",
    parseTimeOfDay: "09:30",
    parseUtcOffset: "+05:30",
    removeDuplicateDates: { dates: [date], timeZone: "UTC" },
    reviveIsoDateTimes: date,
    roundDuration: {
        duration: { hours: 1, minutes: 20 },
        smallestUnit: "hour",
        relativeTo: date,
        timeZone: "UTC",
    },
    roundToUnit: { date, unit: "day", timeZone: "UTC" },
    setDateParts: {
        date,
        parts: { year: 2026, month: 11, day: 26 },
        timeZone: "UTC",
    },
    sortDates: { dates: [date, later], timeZone: "UTC" },
    splitInterval: {
        start: date,
        end: later,
        step: { hours: 6 },
        timeZone: "UTC",
    },
    startOfUnit: { date, unit: "day", timeZone: "UTC" },
    subtractDuration: { date, duration: { hours: 1 }, timeZone: "UTC" },
    subtractIntervals: {
        start: date,
        end: later,
        removed: [interval],
        timeZone: "UTC",
    },
    toDate: date,
    toExcelSerialDate: { date, timeZone: "UTC" },
    toJulianDate: date,
    getTimeZoneOfWindowsName: "India Standard Time",
    listCalendarEventOccurrences: {
        events: [{ uid: "a", start: date, recurrence: rule }],
        start: date,
        end: later,
        timeZone: "UTC",
    },
    parseNaturalRecurrence: {
        text: "every weekday at 9am",
        start: date,
        timeZone: "UTC",
    },
};

const awkwardDates = [
    new Date(Number.NaN),
    Number.NaN,
    "",
    "2024-02-30",
    8.64e15 + 1,
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    1_000_000,
];
const awkwardStrings = ["", " \n\n ", "a", "x".repeat(2_000)];
const awkwardZones = ["", "Not/AZone", "xx-invalid-"];

/** Fields the type files mark optional. */
const optionalFields = new Set([
    "alignToUnit",
    "businessHours",
    "calendar",
    "count",
    "dailyWindow",
    "dateStyle",
    "dateSystem",
    "disambiguation",
    "endDate",
    "fiscalYearLabel",
    "fixedWeekCount",
    "fractionDigits",
    "fromTimeZone",
    "holidays",
    "hourCycle",
    "includeCurrentDay",
    "includeEnd",
    "includeName",
    "includeNow",
    "includeStart",
    "includeTimeZoneName",
    "includeToday",
    "increment",
    "interval",
    "largestUnit",
    "leapDayBirthdayInCommonYears",
    "limit",
    "locale",
    "matchObservedDate",
    "maximumUnitCount",
    "mergeTouching",
    "minimumDaysInFirstWeek",
    "mode",
    "now",
    "numberingSystem",
    "overflow",
    "preferFuture",
    "precision",
    "referenceDate",
    "relativeTo",
    "seconds",
    "shortest",
    "showMilliseconds",
    "smallestUnit",
    "startDate",
    "step",
    "style",
    "timeStyle",
    "timeZone",
    "tradition",
    "unitDisplay",
    "useZForZero",
    "weekStartsOn",
    "width",
    "workingDays",
    "alwaysShowHours",
    "at",
    "by",
    "countTouchingAsOverlap",
    "restDays",
]);

const functionNames = Object.entries(sweptFunctions)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        (name) => {
            const call = (
                sweptFunctions as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name],
            )) {
                if (name === "reviveIsoDateTimes") {
                    call("key", argument);
                    continue;
                }
                call(argument);
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary, "")];
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary) &&
        !(ordinary instanceof Date)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value, field)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
            if (optionalFields.has(field)) {
                variants.push(omitField(ordinary, field));
            }
        }
    }
    if (
        name === "reviveIsoDateTimes" ||
        name === "isValidDate" ||
        name === "toDate"
    ) {
        variants.push(...awkwardStrings, ...awkwardDates);
    }
    if (
        name === "isValidTimeZone" ||
        name === "isValidDuration" ||
        name === "isValidInterval"
    ) {
        variants.push(...awkwardStrings, ...awkwardNumbers, ...awkwardDates);
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    if (field === "timeZone" || field.endsWith("TimeZone")) return awkwardZones;
    if (field === "locale") return awkwardZones;
    if (
        field === "date" ||
        field === "anchor" ||
        field === "now" ||
        field === "start" ||
        field === "end" ||
        field === "target" ||
        field === "birthDate" ||
        field === "relativeTo" ||
        field === "at" ||
        field === "earlier" ||
        field === "later" ||
        field === "referenceDate" ||
        field === "startedAt"
    ) {
        return awkwardDates;
    }
    if (typeof value === "string") return awkwardStrings;
    if (typeof value === "number") return awkwardNumbers;
    if (value instanceof Date) return awkwardDates;

    return [];
}

/** A copy of `value` without `field`. */
function omitField(value: object, field: string): object {
    const copy = { ...value } as Record<string, unknown>;
    delete copy[field];
    return copy;
}

/** Freezes `value` and every nested object, array, and date. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
