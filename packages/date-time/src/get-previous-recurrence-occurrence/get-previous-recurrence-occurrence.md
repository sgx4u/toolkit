# `getPreviousRecurrenceOccurrence`

Returns the previous occurrence of a rule.

## Import

```ts
import { getPreviousRecurrenceOccurrence } from "@sgx4u/date-time/recurrence";
```

## Signature

```ts
function getPreviousRecurrenceOccurrence(
    getPreviousRecurrenceOccurrenceArguments: GetNextRecurrenceOccurrenceArgumentsType,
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
import { getPreviousRecurrenceOccurrence } from "@sgx4u/date-time/recurrence";

getPreviousRecurrenceOccurrence({
    rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
    now: "2026-11-28T09:00:00Z",
})?.toISOString();
// "2026-11-27T09:00:00.000Z"

getPreviousRecurrenceOccurrence({
    rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
    now: "2026-11-27T09:00:00Z",
    includeNow: true,
})?.toISOString();
// "2026-11-27T09:00:00.000Z"

getPreviousRecurrenceOccurrence({
    rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
    now: "2026-11-26T09:00:00Z",
})?.toISOString();
// undefined
```

## Edge cases

`includeNow` defaults to `false`, so an occurrence at `now` is skipped and the previous one is returned. The search goes back from `now`, or from the end of the rule when that is earlier. It covers 400 years, times the interval for a daily, weekly, monthly or yearly rule, up to the range of `Date`, so a rule such as 29 February on a Monday, which can wait 40 years, or a yearly rule with an interval of 500, is found. The result is `undefined` when nothing in the rule falls before `now` in that range, which includes the start instant itself when `includeNow` is `false`. A rule that RFC 5545 does not allow, or a `now` that is not a real date, also returns `undefined`. A floating rule is evaluated in UTC. The rule expands the same way [`listRecurrenceOccurrences`](../list-recurrence-occurrences/list-recurrence-occurrences.md) does: a month without the day is skipped, a rule with `count` is counted from its start, and `additionalDates` count as occurrences, however far away they are. A `rule` that is not an object or an `includeNow` that is not a boolean throws `TypeError`. An unusable `timeZone` in the rule throws `RangeError`.

## Related

- [`getNextRecurrenceOccurrence`](../get-next-recurrence-occurrence/get-next-recurrence-occurrence.md)
- [`listRecurrenceOccurrences`](../list-recurrence-occurrences/list-recurrence-occurrences.md)
- [`isValidRecurrenceRule`](../is-valid-recurrence-rule/is-valid-recurrence-rule.md)
