# `createNaturalLanguage`

Builds English date functions with the same config as `createDateTime`.

## Import

```ts
import { createNaturalLanguage } from "@sgx4u/date-time/natural-language";
```

## Signature

```ts
function createNaturalLanguage<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): NaturalLanguageInstanceType<Config>;
```

## Parameters

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** The zone a phrase is read in. IANA time zone, `"UTC"`, or a fixed offset (`+05:30`, `+0530`, `+05`).

### `now`

- **Type:** `() => Date`
- **Required:** no
- **Default:** `() => new Date()`
- **Meaning:** Clock used when a call does not pass `now`.

## Examples

```ts
const english = createNaturalLanguage({
    timeZone: "UTC",
    now: () => new Date("2026-06-15T12:00:00Z"),
});
english.parseNaturalDate({ text: "tomorrow" })?.toISOString();
// "2026-06-16T00:00:00.000Z"
```

## Edge cases

Omitting `config` keeps the built-in defaults. The other `createDateTime` fields are checked and accepted, so one config object can serve every factory, but nothing here reads them. A field with the wrong type throws a `TypeError`. A time zone, locale, weekday, or other setting this runtime cannot use throws a `RangeError`.

## Related

- [`createDateTime`](../create-date-time/create-date-time.md) binds the same config for the root functions.
- [`parseNaturalDate`](../parse-natural-date/parse-natural-date.md) parses one phrase without a bound config.
