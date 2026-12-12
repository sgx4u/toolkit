# `listRecurrenceOccurrences`

Lists occurrences inside an interval.

## Import

```ts
import { listRecurrenceOccurrences } from "@sgx4u/date-time/recurrence";
```

## Signature

```ts
function listRecurrenceOccurrences(
    listRecurrenceOccurrencesArguments: ListRecurrenceOccurrencesArgumentsType,
): Date[] | undefined;
```

## Parameters

### `rule`

- **Type:** `RecurrenceRuleType`
- **Required:** yes
- **Default:**
- **Meaning:** The recurrence rule. It must follow RFC 5545, see Edge cases.

### `start`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The inclusive start of the half-open search window. A date-only string is midnight in the rule's zone.

### `end`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The exclusive end of the half-open search window. A date-only string is midnight in the rule's zone.

### `limit`

- **Type:** `number`
- **Required:** no
- **Default:** `1000`
- **Meaning:** The most occurrences that may be returned, from 1 through 10,000,000. More than this in the window throws.

## Examples

```ts
import { listRecurrenceOccurrences } from "@sgx4u/date-time/recurrence";

listRecurrenceOccurrences({
    rule: {
        start: new Date("2026-11-26T09:00:00Z"),
        frequency: "daily",
        count: 2,
    },
    start: new Date("2026-11-26T00:00:00Z"),
    end: new Date("2026-11-30T00:00:00Z"),
})?.map((date) => date.toISOString());
// ["2026-11-26T09:00:00.000Z", "2026-11-27T09:00:00.000Z"]

listRecurrenceOccurrences({
    rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
    start: new Date("2026-11-27T00:00:00Z"),
    end: new Date("2026-11-28T00:00:00Z"),
    limit: 10,
})?.length;
// 1

listRecurrenceOccurrences({
    rule: {
        start: new Date("2024-01-31T00:00:00Z"),
        frequency: "monthly",
        count: 4,
    },
    start: new Date("2024-01-01T00:00:00Z"),
    end: new Date("2025-01-01T00:00:00Z"),
})?.map((date) => date.toISOString());
// ["2024-01-31T00:00:00.000Z", "2024-03-31T00:00:00.000Z", "2024-05-31T00:00:00.000Z", "2024-07-31T00:00:00.000Z"]
```

## Edge cases

The window is half-open. Occurrences are generated on the wall clock in the rule's time zone, and a wall time that a zone skips has no occurrence. A wall time that a zone repeats is its earlier instant, except a start in the later pass, which is the first occurrence at its own instant and counts once. A floating rule is evaluated in UTC. A month or year that lacks the day is skipped, as RFC 5545 says: a monthly rule that starts on 31 January repeats on 31 March and 31 May, and 29 February repeats in leap years only. Each step is counted from the start, so a day that was skipped never moves later occurrences.

A yearly rule expands `byWeekday` over the whole year, or over each `byMonth` month, and `byMonthDay` over every month. A number in `byWeekday` counts inside the year, or inside each `byMonth` month. A yearly rule with `byYearDay` expands those days, including negative values that count from the end, and `byWeekday`, `byMonthDay`, and `byMonth` keep only the days they name. A weekly rule expands `byWeekday` inside the week that starts on `weekStart`, which defaults to Monday. A week-number rule uses the weekday of the start only when it names no `byWeekday`, `byMonthDay`, or `byYearDay`; with a day of the month or year, every weekday of the week is a candidate and the day limits the set.

Occurrences keep the milliseconds of `start`, and `additionalDates` and `excludedDates` are compared to the millisecond. An hourly, minutely, or secondly rule steps in elapsed time, so both passes of a repeated hour are listed. A daily or longer rule keeps the wall clock. `count` counts the rule's own occurrences before `excludedDates` remove any. `additionalDates` are added after counting. One before the start of the rule is ignored, because the start is the first instance. A rule far from its start is reached without counting the periods in between. A rule with `count` is counted from its start, a day at a time: an hourly, minutely, or secondly rule counts the steps of a whole day from where they fall, so a `count` of any size is cheap, with or without `byMonth`, `byHour`, `byMinute`, or `bySecond`. A rule with `bySetPosition` has to visit every step before the window, and one that needs more than a million steps throws `RangeError`. A rule that can never match, such as an hour a step never lands on, or the 30th of February, is ruled out without walking its years. Every instant of the `Date` range can be an occurrence.

A rule that RFC 5545 does not allow returns `undefined`: an `interval` or `count` below 1, `count` with `until`, a value out of range, an empty list, `byWeekNumber` outside a yearly rule, `byYearDay` outside a yearly, hourly, minutely, or secondly rule, `byMonthDay` in a weekly rule, a number in `byWeekday` outside a monthly or yearly rule, with `byWeekNumber`, above 5 in a month or in a yearly rule with `byMonth`, or above 53 in a yearly rule without it, and `bySetPosition` with no other `by` part. A `start` or `end` that is not a real date, or an `end` before `start`, also returns `undefined`. A list with a hole, such as `[9, , 11]`, makes the rule invalid. A `rule` that is not an object, or a `limit` that is not a number, throws `TypeError`. A `limit` that is not a positive integer, an unusable `timeZone` in the rule, or more occurrences than `limit` throws `RangeError`. Options are checked before the rule and dates.

## Related

- [`getNextRecurrenceOccurrence`](../get-next-recurrence-occurrence/get-next-recurrence-occurrence.md)
- [`getPreviousRecurrenceOccurrence`](../get-previous-recurrence-occurrence/get-previous-recurrence-occurrence.md)
- [`isValidRecurrenceRule`](../is-valid-recurrence-rule/is-valid-recurrence-rule.md)
