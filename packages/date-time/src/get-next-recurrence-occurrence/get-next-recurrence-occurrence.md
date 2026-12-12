# `getNextRecurrenceOccurrence`

Returns the next occurrence of a rule.

## Import

```ts
import { getNextRecurrenceOccurrence } from "@sgx4u/date-time/recurrence";
```

## Signature

```ts
function getNextRecurrenceOccurrence(
    getNextRecurrenceOccurrenceArguments: GetNextRecurrenceOccurrenceArgumentsType,
): Date | undefined;
```

## Parameters

### `rule`

- **Type:** `RecurrenceRuleType`
- **Required:** yes
- **Default:**
- **Meaning:** The recurrence rule.

### `includeNow`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Whether an occurrence exactly at `now` counts.

### `now`

- **Type:** `DateInputType`
- **Required:** no
- **Default:** `Date.now()`, read on each call.
- **Meaning:** The instant to use instead of the current time.

## Examples

```ts
import { getNextRecurrenceOccurrence } from "@sgx4u/date-time/recurrence";

getNextRecurrenceOccurrence({
    rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
    now: "2026-11-26T09:00:00Z",
})?.toISOString();
// "2026-11-27T09:00:00.000Z"

getNextRecurrenceOccurrence({
    rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
    now: "2026-11-26T09:00:00Z",
    includeNow: true,
})?.toISOString();
// "2026-11-26T09:00:00.000Z"

getNextRecurrenceOccurrence({
    rule: {
        start: new Date("2026-11-26T09:00:00Z"),
        frequency: "daily",
        count: 1,
    },
    now: "2026-11-27T09:00:00Z",
})?.toISOString();
// undefined
```

## Edge cases

`includeNow` defaults to `false`, so an occurrence at `now` is skipped. The search starts at `now`, or at the start of the rule when that is later. It covers 400 years, times the interval for a daily, weekly, monthly or yearly rule, up to the range of `Date`, so a rule such as 29 February on a Monday, which can wait 40 years, or a yearly rule with an interval of 500, is found. The result is `undefined` when the rule has no occurrence in that range, including after `count` or `until`. A rule that RFC 5545 does not allow, or a `now` that is not a real date, also returns `undefined`. A floating rule, one without `timeZone`, is evaluated in UTC. The rule expands the same way [`listRecurrenceOccurrences`](../list-recurrence-occurrences/list-recurrence-occurrences.md) does: a month without the day is skipped, a rule with `count` is counted from its start, and `additionalDates` count as occurrences, however far away they are. A `rule` that is not an object or an `includeNow` that is not a boolean throws `TypeError`. An unusable `timeZone` in the rule throws `RangeError`.

## Related

- [`getPreviousRecurrenceOccurrence`](../get-previous-recurrence-occurrence/get-previous-recurrence-occurrence.md)
- [`listRecurrenceOccurrences`](../list-recurrence-occurrences/list-recurrence-occurrences.md)
- [`isValidRecurrenceRule`](../is-valid-recurrence-rule/is-valid-recurrence-rule.md)
