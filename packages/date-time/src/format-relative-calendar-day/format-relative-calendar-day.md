# `formatRelativeCalendarDay`

Formats a date as a nearby day plus a time, then as a full date.

## Import

```ts
import { formatRelativeCalendarDay } from "@sgx4u/date-time";
```

## Signature

```ts
function formatRelativeCalendarDay(
    formatRelativeCalendarDayArguments: FormatRelativeCalendarDayArgumentsType,
): string | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to describe.

### `timeStyle`

- **Type:** `"short" | "medium"`
- **Required:** no
- **Default:** `"short"`
- **Meaning:** The length of the time.

### `now`

- **Type:** `DateInputType`
- **Required:** no
- **Default:** `Date.now()`, read on each call.
- **Meaning:** The instant to use instead of the current time.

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
formatRelativeCalendarDay({
    date: "2026-01-02T17:00:00Z",
    now: "2026-01-02T12:00:00Z",
    timeZone: "UTC",
    locale: "en",
});
// "Today at 5:00 PM"

formatRelativeCalendarDay({
    date: "2026-01-01T17:00:00Z",
    now: "2026-01-02T12:00:00Z",
    timeZone: "UTC",
    locale: "en",
});
// "Yesterday at 5:00 PM"

formatRelativeCalendarDay({
    date: "2026-01-06T17:00:00Z",
    now: "2026-01-02T12:00:00Z",
    timeZone: "UTC",
    locale: "en",
});
// "Tuesday at 5:00 PM"

formatRelativeCalendarDay({
    date: "2024-03-10T07:30:00Z",
    now: "2024-03-10T16:00:00Z",
    timeZone: "America/New_York",
    locale: "en-US",
});
// "Today at 3:30 AM"
```

## Edge cases

The same calendar day is "Today at {time}". The previous and next days use yesterday and tomorrow. Days from 2 through 6 away use the weekday name. Anything further away uses a medium date and the time, such as `"Feb 1, 2026, 5:00 PM"`. `timeStyle: "medium"` writes seconds, such as `"Today at 5:00:00 PM"`. The word between the day and the time is the one `Intl` uses in the locale, so `de` writes `"Gestern um 17:00"`. Names and dates use the Gregorian calendar. An unknown `timeStyle`, `timeZone`, or `locale` throws `RangeError`. A date that is not usable returns `undefined`. On the New York spring-forward morning, `2024-03-10T06:30:00Z` is `"Today at 1:30 AM"` and `2024-03-10T07:30:00Z` is `"Today at 3:30 AM"`.

## Related

- [`formatRelativeTime`](../format-relative-time/format-relative-time.md) writes a relative unit such as `in 3 days`.
- [`getRelativeTimeParts`](../get-relative-time-parts/get-relative-time-parts.md) returns the unit and the value.
