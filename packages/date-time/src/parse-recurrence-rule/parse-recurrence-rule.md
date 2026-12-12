# `parseRecurrenceRule`

Parses an RFC 5545 recurrence.

## Import

```ts
import { parseRecurrenceRule } from "@sgx4u/date-time/recurrence";
```

## Signature

```ts
function parseRecurrenceRule(value: string): RecurrenceRuleType | undefined;
```

## Parameters

### `value`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The rule text.

## Examples

```ts
parseRecurrenceRule("DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY")?.frequency;
// "daily"

parseRecurrenceRule(
    "DTSTART:20261126T090000Z\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR",
)?.interval;
// 2

parseRecurrenceRule(
    "DTSTART:20261126T090000Z\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR",
)?.byWeekday;
// [{ weekday: 1 }, { weekday: 5 }]

parseRecurrenceRule(
    "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;RSCALE=GREGORIAN",
);
// undefined
```

## Edge cases

Text that is not a supported recurrence returns `undefined`. The text must have one `DTSTART` line with `TZID` or `Z`, one `RRULE` line, and may have `RDATE` and `EXDATE` lines. A line folded as RFC 5545 section 3.1 says, with a space or a tab at the start of its continuation, is one line. Numbers are plain digits, a list has no empty item, a part may appear only once, and any other character returns `undefined`. `RSCALE` and `SKIP` return `undefined`. A rule that RFC 5545 does not allow also returns `undefined`: `COUNT` with `UNTIL`, a value out of range, a part the frequency cannot take, such as `BYYEARDAY` on a daily rule, a number in `BYDAY` outside a monthly or yearly rule, or `BYSETPOS` with no other `BY` part. A floating start, one with no `Z` and no `TZID`, is stored as an instant and evaluated in UTC. A `TZID` is kept on `timeZone` for later expansion. A stamp with no `Z` and no `TZID` of its own, in `UNTIL`, `RDATE`, or `EXDATE`, is read in the zone of `DTSTART`, wherever its line is. An `RDATE` or `EXDATE` line may carry its own `TZID` and `VALUE=DATE`. `VALUE=PERIOD` and other parameters return `undefined`. A time zone the runtime does not know returns `undefined`. A value that is not a string throws `TypeError`.

## Related

- [`formatRecurrenceRule`](../format-recurrence-rule/format-recurrence-rule.md) writes a rule as RFC 5545 text.
- [`isValidRecurrenceRule`](../is-valid-recurrence-rule/is-valid-recurrence-rule.md) reports whether text is supported.
- [`describeRecurrenceRule`](../describe-recurrence-rule/describe-recurrence-rule.md) describes a rule in English.
