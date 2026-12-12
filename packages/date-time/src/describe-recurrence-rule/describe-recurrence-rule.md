# `describeRecurrenceRule`

Describes a recurrence rule in English.

## Import

```ts
import { describeRecurrenceRule } from "@sgx4u/date-time/recurrence";
```

## Signature

```ts
function describeRecurrenceRule(rule: RecurrenceRuleType): string | undefined;
```

## Parameters

### `rule`

- **Type:** `RecurrenceRuleType`
- **Required:** yes
- **Default:**
- **Meaning:** The rule to describe.

## Examples

```ts
describeRecurrenceRule({
    start: new Date("2026-11-26T09:00:00Z"),
    frequency: "weekly",
    interval: 2,
    byWeekday: [{ weekday: 1 }, { weekday: 5 }],
});
// "Every 2 weeks on Monday and Friday, starting 2026-11-26 09:00 in UTC"

describeRecurrenceRule({
    start: new Date("2024-02-29T00:00:00Z"),
    frequency: "yearly",
});
// "Every year, starting 2024-02-29 00:00 in UTC"

describeRecurrenceRule({
    start: new Date("2025-12-31T00:00:00Z"),
    frequency: "monthly",
    interval: 3,
});
// "Every 3 months, starting 2025-12-31 00:00 in UTC"

describeRecurrenceRule({
    start: new Date("2026-11-26T09:00:00Z"),
    frequency: "monthly",
    byWeekday: [
        { weekday: 2, occurrence: 2 },
        { weekday: 5, occurrence: -1 },
    ],
    byHour: [9, 17],
    count: 6,
});
// "Every month on the 2nd Tuesday and the last Friday at hours 9 and 17, 6 times, starting 2026-11-26 09:00 in UTC"
```

## Edge cases

An omitted `interval` is described as every one of the frequency. The text ends with `starting` and the start date and time in the zone of the rule, or UTC for a floating rule, so two rules that start at different times read differently. `until`, `additionalDates`, and `excludedDates` are written in that zone, and a `count` of 1 is `once`. Every part of the rule is written, so two rules that repeat differently read differently: `byMonth`, `byWeekNumber`, `byYearDay`, `byMonthDay`, `byWeekday` with its numbers, `byHour`, `byMinute`, `bySecond`, `bySetPosition`, a `weekStart` other than Monday, `count` or `until`, and `additionalDates` and `excludedDates`. A rule that RFC 5545 does not allow returns `undefined`. A rule that is not an object throws `TypeError`, and an unusable `timeZone` in the rule throws `RangeError`.

## Related

- [`formatRecurrenceRule`](../format-recurrence-rule/format-recurrence-rule.md) writes the same rule as RFC 5545 text.
- [`parseRecurrenceRule`](../parse-recurrence-rule/parse-recurrence-rule.md) reads RFC 5545 text into a rule.
- [`listRecurrenceOccurrences`](../list-recurrence-occurrences/list-recurrence-occurrences.md) lists the instants the rule produces.
