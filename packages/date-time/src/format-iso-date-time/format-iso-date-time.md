# `formatIsoDateTime`

Formats an instant as an ISO date-time with a numeric offset.

## Import

```ts
import { formatIsoDateTime } from "@sgx4u/date-time";
```

## Signature

```ts
function formatIsoDateTime(
    formatIsoDateTimeArguments: FormatIsoDateTimeArgumentsType,
): string | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant to format.

### `precision`

- **Type:** `"minute" | "second" | "millisecond"`
- **Required:** no
- **Default:** `"millisecond"`
- **Meaning:** The smallest field written after the minute.

### `includeTimeZoneName`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Whether to append `[zone]` for an IANA time zone.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
formatIsoDateTime({ date: "2024-02-29T00:00:00.000Z", timeZone: "UTC" });
// "2024-02-29T00:00:00.000Z"

formatIsoDateTime({
    date: "2026-11-25T22:00:00.000Z",
    timeZone: "Asia/Kolkata",
    precision: "minute",
});
// "2026-11-26T03:30+05:30"

formatIsoDateTime({
    date: "2024-02-28T18:30:00.000Z",
    timeZone: "Asia/Kolkata",
});
// "2024-02-29T00:00:00.000+05:30"

formatIsoDateTime({
    date: "2024-03-10T06:30:00.000Z",
    timeZone: "America/New_York",
    precision: "minute",
});
// "2024-03-10T01:30-05:00"
```

## Edge cases

The offset is `Z` only when `timeZone` is `"UTC"`. Any other offset is written as `±HH:mm`, or `±HH:mm:ss` when the zone's offset at that instant has seconds, as many zones did before 1950, so the text names the same instant and `parseIsoDateTime` reads it back. A year outside 0 through 9999 is an expanded year such as `+012345`. `includeTimeZoneName` appends `[zone]` for an IANA name, including `[UTC]`. An unknown `precision` throws `RangeError`. A date that is not usable returns `undefined`. On the New York spring-forward morning, `2024-03-10T06:30:00.000Z` is still `01:30-05:00`.

## Related

- [`formatIsoDate`](../format-iso-date/format-iso-date.md) writes only the calendar date.
- [`parseIsoDateTime`](../parse-iso-date-time/parse-iso-date-time.md) reads an ISO date-time.
