# `toDate`

Returns a new `Date` for `date`.

## Import

```ts
import { toDate } from "@sgx4u/date-time";
```

## Signature

```ts
function toDate(toDateArguments: ToDateArgumentsType): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** A `Date`, a millisecond timestamp, or a strict date string.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
toDate({
    date: "2026-11-26",
    timeZone: "Asia/Kolkata",
})?.toISOString();
// "2026-11-25T18:30:00.000Z"

toDate({ date: "2026-11-26", timeZone: "UTC" })?.toISOString();
// "2026-11-26T00:00:00.000Z"

toDate({ date: "2024-02-29T00:00:00+0530" })?.toISOString();
// "2024-02-28T18:30:00.000Z"

toDate({
    date: "2024-09-08",
    timeZone: "America/Santiago",
})?.toISOString();
// "2024-09-08T04:00:00.000Z"
```

## Edge cases

A `Date` or a millisecond timestamp is that instant, and the result is a new object. A date-time string with an offset is that exact instant. `timeZone` applies to a `YYYY-MM-DD` string, which is midnight in that zone. A value that is not a real date returns `undefined`. An unusable `timeZone` throws `RangeError`.

A date-only midnight uses compatible disambiguation. A daylight-saving gap that skips midnight moves forward to the first instant that exists, which is why `2024-09-08` in `America/Santiago` is `2024-09-08T04:00:00.000Z`. A repeated midnight keeps the earlier instant.

## Related

- [`parseISODate`](../parse-iso-date/parse-iso-date.md) parses `YYYY-MM-DD` and returns `undefined` for invalid text.
- [`isValidDate`](../is-valid-date/is-valid-date.md) reports whether a value is a real date.
- [`getDateParts`](../get-date-parts/get-date-parts.md) reads the wall-clock fields of the result.
