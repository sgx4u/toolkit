# `formatTimeOfDay`

Formats a time of day in a locale.

## Import

```ts
import { formatTimeOfDay } from "@sgx4u/date-time";
```

## Signature

```ts
function formatTimeOfDay(
    formatTimeOfDayArguments: FormatTimeOfDayArgumentsType,
): string | undefined;
```

## Parameters

### `time`

- **Type:** `TimeOfDayType`
- **Required:** yes
- **Default:**
- **Meaning:** The time to format.

### `precision`

- **Type:** `"minute" | "second" | "millisecond"`
- **Required:** no
- **Default:** `"minute"`
- **Meaning:** Which fields are shown.

### `hourCycle`

- **Type:** `"h12" | "h23"`
- **Required:** no
- **Default:**
- **Meaning:** A 12-hour or 24-hour clock. Omitted uses the locale's cycle.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime's default locale.
- **Meaning:** A BCP 47 language tag, or a list of tags in preference order.

## Examples

```ts
formatTimeOfDay({
    time: { hour: 15, minute: 30, second: 4, millisecond: 7 },
    locale: "en-US",
    hourCycle: "h23",
});
// "15:30"

formatTimeOfDay({
    time: { hour: 15, minute: 30, second: 4, millisecond: 7 },
    locale: "en-US",
});
// "3:30 PM"

formatTimeOfDay({
    time: { hour: 0, minute: 0, second: 0, millisecond: 0 },
    locale: "en-US",
    hourCycle: "h12",
});
// "12:00 AM"

formatTimeOfDay({
    time: { hour: 23, minute: 59, second: 59, millisecond: 7 },
    locale: "en-US",
    hourCycle: "h23",
    precision: "millisecond",
});
// "23:59:59.007"
```

## Edge cases

An unknown `precision`, hour cycle, or locale throws `RangeError`, and it is reported before `time` is read. A time that is not an object, or whose hour is outside 0 through 23, minute or second outside 0 through 59, or millisecond outside 0 through 999, or any field is not a whole number, returns `undefined`. Midnight on a 12-hour clock is `12:00 AM`. Seconds are shown only when `precision` is `"second"` or `"millisecond"`.

## Related

- [`parseTimeOfDay`](../parse-time-of-day/parse-time-of-day.md) reads a clock string.
- [`getTimeOfDay`](../get-time-of-day/get-time-of-day.md) reads the time of day from an instant.
- [`addToTimeOfDay`](../add-to-time-of-day/add-to-time-of-day.md) adds a duration and wraps past midnight.
