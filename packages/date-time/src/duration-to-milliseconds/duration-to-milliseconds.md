# `durationToMilliseconds`

Returns the exact length of a duration in milliseconds.

## Import

```ts
import { durationToMilliseconds } from "@sgx4u/date-time";
```

## Signature

```ts
function durationToMilliseconds(
    durationToMillisecondsArguments: DurationToMillisecondsArgumentsType,
): number | undefined;
```

## Parameters

### `duration`

- **Type:** `DurationType`
- **Required:** yes
- **Default:**
- **Meaning:** The duration to measure.

### `relativeTo`

- **Type:** `DateInputType`
- **Required:** no
- **Default:**
- **Meaning:** The instant used when the duration contains months or years.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
durationToMilliseconds({ duration: { hours: 1, minutes: 30 } }); // 5400000
```

One month from 31 January 2026 is the length through 28 February:

```ts
durationToMilliseconds({
    duration: { months: 1 },
    relativeTo: "2026-01-31T00:00:00Z",
    timeZone: "UTC",
}); // 2419200000
```

## Edge cases

Without `relativeTo`, a day is 24 hours and a week is 7 days. Months or years without `relativeTo` throw `RangeError`. A bad `duration` or `relativeTo`, or a length too large for a number, returns `undefined`. An unusable `timeZone` throws `RangeError`, even without `relativeTo`.

## Related

- [`millisecondsToDuration`](../milliseconds-to-duration/milliseconds-to-duration.md)
- [`normalizeDuration`](../normalize-duration/normalize-duration.md)
