# `parseLocaleDate`

Parses a numeric date written the way the locale writes it.

## Import

```ts
import { parseLocaleDate } from "@sgx4u/date-time";
```

## Signature

```ts
function parseLocaleDate(
    parseLocaleDateArguments: ParseLocaleDateArgumentsType,
): Date | undefined;
```

## Parameters

### `value`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The candidate text.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime's default locale.
- **Meaning:** A BCP 47 language tag, or a list of tags in preference order.

## Examples

```ts
parseLocaleDate({
    value: "11/26/2026",
    locale: "en-US",
    timeZone: "UTC",
})?.toISOString();
// "2026-11-26T00:00:00.000Z"

parseLocaleDate({
    value: "26/11/2026",
    locale: "en-GB",
    timeZone: "UTC",
})?.toISOString();
// "2026-11-26T00:00:00.000Z"

parseLocaleDate({
    value: "11/26/2026",
    locale: "en-US",
    timeZone: "Asia/Kolkata",
})?.toISOString();
// "2026-11-25T18:30:00.000Z"

parseLocaleDate({ value: "02/30/2026", locale: "en-US", timeZone: "UTC" });
// undefined
```

## Edge cases

The order of day, month, and year, the digits, and any suffix such as the Bulgarian `г.` are the ones `Intl` writes for the locale in the Gregorian calendar, so what `Intl` writes round trips, including `th-TH` (2026, not 2569), `ar` with direction marks, `ar-EG` with Arabic-Indic digits, and `fa-IR`. Text that does not match the locale's numeric pattern returns `undefined`, and so does a number such as `1e1`. An unusable `timeZone` or `locale` throws `RangeError`, even when the text does not match. Separators may be `/`, `.`, `-`, or a space. Day and month may be one or two digits. The year must be `1000` through `9999`. An impossible day, such as February 30, returns `undefined`. A value that is not a string throws `TypeError`.

The result is midnight in `timeZone`, using compatible disambiguation. A daylight-saving gap that skips midnight moves forward to the first instant that exists. In `America/Santiago`, September 8, 2024 is `2024-09-08T04:00:00.000Z`. A repeated midnight keeps the earlier instant.

## Related

- [`getLocaleDatePattern`](../get-locale-date-pattern/get-locale-date-pattern.md) returns the pattern this parser follows.
- [`parseDateWithPattern`](../parse-date-with-pattern/parse-date-with-pattern.md) parses an explicit pattern.
- [`parseISODate`](../parse-iso-date/parse-iso-date.md) parses `YYYY-MM-DD`.
