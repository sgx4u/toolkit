# `createRecurrence`

Builds recurrence functions with the same config as `createDateTime`.

## Import

```ts
import { createRecurrence } from "@sgx4u/date-time/recurrence";
```

## Signature

```ts
function createRecurrence<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): RecurrenceInstanceType<Config>;
```

## Parameters

### `now`

- **Type:** `() => Date`
- **Required:** no
- **Default:** `() => new Date()`
- **Meaning:** Clock used when the next and previous functions do not pass `now`.

## Examples

```ts
const recurrence = createRecurrence({
    now: () => new Date("2026-11-27T12:00:00Z"),
});
recurrence
    .getNextRecurrenceOccurrence({
        rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
    })
    ?.toISOString();
// "2026-11-28T09:00:00.000Z"
```

## Edge cases

Omitting `config` keeps the built-in defaults. The other `createDateTime` fields are checked and accepted, so one config object can serve every factory, but nothing here reads them. That includes `timeZone` and `weekStartsOn`: a rule holds its own `timeZone` and `weekStart`, and one without `timeZone` is read in UTC, as a `DTSTART` that ends in `Z` asks. A field with the wrong type throws a `TypeError`. A time zone, locale, weekday, or other setting this runtime cannot use throws a `RangeError`.

## Related

- [`createDateTime`](../create-date-time/create-date-time.md) binds the same config for the root functions.
- [`parseRecurrenceRule`](../parse-recurrence-rule/parse-recurrence-rule.md) parses one rule without a bound config.
