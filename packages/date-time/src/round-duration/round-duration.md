# `roundDuration`

Rounds a duration to a unit.

## Import

```ts
import { roundDuration } from "@sgx4u/date-time";
```

## Signature

```ts
function roundDuration(
    roundDurationArguments: RoundDurationArgumentsType,
): DurationType | undefined;
```

## Parameters

### `duration`

- **Type:** `DurationType`
- **Required:** yes
- **Default:**
- **Meaning:** The duration to round.

### `smallestUnit`

- **Type:** `TimeUnitType`
- **Required:** yes
- **Default:**
- **Meaning:** The unit the result is rounded to.

### `mode`

- **Type:** `"nearest" | "down" | "up"`
- **Required:** no
- **Default:** `"nearest"`
- **Meaning:** `"nearest"` rounds half away from zero. `"down"` moves toward zero.

### `relativeTo`

- **Type:** `DateInputType`
- **Required:** no
- **Default:**
- **Meaning:** The instant used when the duration contains months or years, or when `smallestUnit` is a calendar unit. With it, days, weeks, months, quarters, and years are counted on the calendar in `timeZone`.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
roundDuration({ duration: { minutes: 90 }, smallestUnit: "hour" });
// { hours: 2 }

roundDuration({
    duration: { minutes: 20 },
    smallestUnit: "hour",
    mode: "down",
});
// {}

roundDuration({ duration: { minutes: 20 }, smallestUnit: "hour", mode: "up" });
// { hours: 1 }

roundDuration({ duration: { minutes: -90 }, smallestUnit: "hour" });
// { hours: -2 }

roundDuration({
    duration: { hours: 11.6 },
    smallestUnit: "day",
    relativeTo: "2026-03-08",
    timeZone: "America/New_York",
});
// { days: 1 }, because that day has 23 hours
```

## Edge cases

A result of zero is `{}`. A negative duration keeps its sign. Clock units use fixed lengths. Without `relativeTo`, a day is 24 hours and a week is 7 of those days. `smallestUnit` of `"year"`, `"quarter"`, or `"month"` needs `relativeTo`, and so does a `duration` with months or years. A missing one throws `RangeError`. A bad `duration` or `relativeTo`, or a duration that ends outside the range of `Date`, returns `undefined`. An unknown `mode` throws `RangeError`.

When `relativeTo` is set, days, weeks, months, quarters, and years are counted on the calendar from that instant in `timeZone`, and a fraction is measured against the real length of that unit. A day of 23 or 25 hours across a clock change is still one day: 11.6 hours rounds to one day on 2026-03-08 in New York.

## Related

- [`roundToUnit`](../round-to-unit/round-to-unit.md) rounds a date to a unit increment.
- [`durationToMilliseconds`](../duration-to-milliseconds/duration-to-milliseconds.md) measures a duration from an instant.
- [`normalizeDuration`](../normalize-duration/normalize-duration.md) balances a duration into larger units.
