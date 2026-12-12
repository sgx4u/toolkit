# `formatISODate`

Formats the calendar date in a time zone as `YYYY-MM-DD`.

## Import

```ts
import { formatISODate } from "@sgx4u/date-time";
```

## Signature

```ts
function formatISODate(
    formatIsoDateArguments: FormatISODateArgumentsType,
): string | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant to format.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
formatISODate({
    date: "2026-11-25T22:00:00Z",
    timeZone: "Asia/Kolkata",
});
// "2026-11-26"

formatISODate({
    date: "2024-02-29T00:00:00Z",
    timeZone: "UTC",
});
// "2024-02-29"
```

## Edge cases

The date is the wall-clock date in the zone. `2026-11-25T22:00:00Z` is still 25 November in UTC and is 26 November in `Asia/Kolkata`. A year outside 0 through 9999 is an ISO 8601 expanded year with a sign and six digits, such as `+012345-01-01` and `-000001-01-01`. A date that is not usable returns `undefined`. An unusable `timeZone` throws `RangeError`.

## Related

- [`formatISODateTime`](../format-iso-date-time/format-iso-date-time.md) writes the date, time, and offset.
- [`parseISODate`](../parse-iso-date/parse-iso-date.md) reads a `YYYY-MM-DD` string.
