# `formatRecurrenceRule`

Writes a recurrence rule as RFC 5545 text.

## Import

```ts
import { formatRecurrenceRule } from "@sgx4u/date-time/recurrence";
```

## Signature

```ts
function formatRecurrenceRule(rule: RecurrenceRuleType): string | undefined;
```

## Parameters

### `rule`

- **Type:** `RecurrenceRuleType`
- **Required:** yes
- **Default:**
- **Meaning:** The rule to write.

## Examples

```ts
formatRecurrenceRule({
    start: new Date("2024-12-31T00:00:00Z"),
    frequency: "monthly",
    interval: 1,
    byWeekday: [{ weekday: 2, occurrence: -1 }],
});
// "DTSTART:20241231T000000Z\nRRULE:FREQ=MONTHLY;BYDAY=-1TU"

formatRecurrenceRule({
    start: new Date("2024-02-29T12:00:00Z"),
    frequency: "yearly",
    excludedDates: [new Date("2028-02-29T12:00:00Z")],
});
// "DTSTART:20240229T120000Z\nRRULE:FREQ=YEARLY\nEXDATE:20280229T120000Z"

formatRecurrenceRule({
    start: new Date("2024-11-03T05:30:00Z"),
    frequency: "daily",
    timeZone: "America/New_York",
});
// "DTSTART;TZID=America/New_York:20241103T013000\nRRULE:FREQ=DAILY"
```

## Edge cases

The default `interval` of `1` is omitted. `RDATE` and `EXDATE` lines are written when the rule has `additionalDates` or `excludedDates`, with a `TZID` when the rule has a time zone. RFC 5545 text has no milliseconds, so those of `start` and of the extra and excluded dates are dropped, and a rule that starts at `09:00:00.500` is written as `09:00:00`. A date whose year in its zone is outside 0000 through 9999 cannot be read back, so such a rule returns `undefined`. A rule that RFC 5545 does not allow, such as an `interval` of 0 or a number in `byWeekday` on a weekly rule, returns `undefined`. A rule that is not an object throws `TypeError`, and an unusable `timeZone` in the rule throws `RangeError`. In `America/New_York`, both fall-back instants `2024-11-03T05:30:00Z` and `2024-11-03T06:30:00Z` write the wall time `20241103T013000`. `2024-03-10T06:30:00Z` writes `20240310T013000`.

## Related

- [`parseRecurrenceRule`](../parse-recurrence-rule/parse-recurrence-rule.md) reads this text back into a rule.
- [`describeRecurrenceRule`](../describe-recurrence-rule/describe-recurrence-rule.md) writes the rule in English.
