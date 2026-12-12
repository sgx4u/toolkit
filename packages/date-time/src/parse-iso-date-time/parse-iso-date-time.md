# `parseIsoDateTime`

Parses an ISO 8601, RFC 3339, or RFC 9557 date-time.

## Import

```ts
import { parseIsoDateTime } from "@sgx4u/date-time";
```

## Signature

```ts
function parseIsoDateTime(
    parseIsoDateTimeArguments: ParseIsoDateTimeArgumentsType,
): Date | undefined;
```

## Parameters

### `value`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The candidate text.

### `defaultTimeZone`

- **Type:** `string`
- **Required:** no
- **Default:**
- **Meaning:** Zone used when the text has no offset.

### `disambiguation`

- **Type:** `DisambiguationType`
- **Required:** no
- **Default:** `"compatible"`
- **Meaning:** Which instant to use at a daylight-saving gap or overlap.

## Examples

```ts
parseIsoDateTime({ value: "2026-11-26T03:30:00+05:30" })?.toISOString();
// "2026-11-25T22:00:00.000Z"

parseIsoDateTime({ value: "2026-11-26T00:00:00.123456Z" })?.toISOString();
// "2026-11-26T00:00:00.123Z"

parseIsoDateTime({ value: "2026-11-26T03:30:00" });
// undefined

parseIsoDateTime({
    value: "2024-03-10T02:30:00",
    defaultTimeZone: "America/New_York",
})?.toISOString();
// "2024-03-10T07:30:00.000Z"
```

## Edge cases

Text that does not match returns `undefined`. That includes an impossible day, a missing offset when `defaultTimeZone` is omitted, and a bracketed zone that disagrees with the numeric offset. Extra fractional digits are truncated to milliseconds. A value that is not a string throws `TypeError`. An unknown `disambiguation` or a `defaultTimeZone` that is not a usable zone throws `RangeError`, even when the text does not match. A year may be an expanded year such as `+012345`. An instant outside the `Date` range returns `undefined`.

`Z`, `±HH:mm`, `±HHmm`, and the forms with seconds, `±HH:mm:ss` and `±HHmmss`, place the instant directly. A bracketed zone or `defaultTimeZone` resolves the wall time in that zone. `"compatible"` moves a skipped time forward by the gap and keeps the earlier instant of a repeated time. On 2024-03-10 in `America/New_York`, `02:30` does not exist: `"compatible"` returns `2024-03-10T07:30:00.000Z`, `"earlier"` returns `2024-03-10T06:30:00.000Z`, and `"reject"` returns `undefined`. On the 2024-11-03 overlap, `01:30` with the default keeps `2024-11-03T05:30:00.000Z`, and `"later"` returns `2024-11-03T06:30:00.000Z`.

## Related

- [`parseIsoDate`](../parse-iso-date/parse-iso-date.md) reads a calendar date as midnight.
- [`formatIsoDateTime`](../format-iso-date-time/format-iso-date-time.md) writes an ISO date-time with a numeric offset.
- [`reviveIsoDateTimes`](../revive-iso-date-times/revive-iso-date-times.md) converts the same offset form inside `JSON.parse`.
