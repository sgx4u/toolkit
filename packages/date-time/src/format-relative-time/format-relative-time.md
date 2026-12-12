# `formatRelativeTime`

Formats a date as relative time, such as `3 days ago` or `in 2 hours`.

## Import

```ts
import { formatRelativeTime } from "@sgx4u/date-time";
```

## Signature

```ts
function formatRelativeTime(
    formatRelativeTimeArguments: FormatRelativeTimeArgumentsType,
): string | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to describe.

### `unit`

- **Type:** `"auto" | TimeUnitType`
- **Required:** no
- **Default:** `"auto"`
- **Meaning:** `"auto"` picks the unit from the elapsed time.

### `style`

- **Type:** `"long" | "short" | "narrow"`
- **Required:** no
- **Default:** `"long"`
- **Meaning:** The length of the unit name.

### `numeric`

- **Type:** `"always" | "auto"`
- **Required:** no
- **Default:** `"auto"`
- **Meaning:** `"auto"` allows words such as "yesterday".

### `now`

- **Type:** `DateInputType`
- **Required:** no
- **Default:** `Date.now()`, read on each call.
- **Meaning:** The instant to use instead of the current time.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime's default locale.
- **Meaning:** A BCP 47 language tag, or a list of tags in preference order.

## Examples

```ts
formatRelativeTime({
    date: "2026-01-04T00:00:00Z",
    now: "2026-01-01T00:00:00Z",
    locale: "en",
});
// "in 3 days"

formatRelativeTime({
    date: "2026-01-01T03:00:00Z",
    now: "2026-01-01T00:00:00Z",
    locale: "en",
    unit: "hour",
});
// "in 3 hours"
```

## Edge cases

The text comes from `Intl.RelativeTimeFormat`. A millisecond result uses `Intl.NumberFormat`. An unknown `style`, `numeric`, `unit`, or `locale` throws `RangeError`. A value of zero is never negative zero. A date that is not usable returns `undefined`. `"auto"` chooses the unit from the elapsed time and does not choose weeks.

## Related

- [`getRelativeTimeParts`](../get-relative-time-parts/get-relative-time-parts.md) returns the value and the unit before formatting.
- [`formatRelativeCalendarDay`](../format-relative-calendar-day/format-relative-calendar-day.md) writes today, yesterday, or a weekday with a time.
