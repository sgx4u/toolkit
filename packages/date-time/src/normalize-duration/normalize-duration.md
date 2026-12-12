# `normalizeDuration`

Balances a duration so smaller units do not overflow.

## Import

```ts
import { normalizeDuration } from "@sgx4u/date-time";
```

## Signature

```ts
function normalizeDuration(
    normalizeDurationArguments: NormalizeDurationArgumentsType,
): DurationType | undefined;
```

## Parameters

### `duration`

- **Type:** `DurationType`
- **Required:** yes
- **Default:**
- **Meaning:** The duration to balance.

### `largestUnit`

- **Type:** `TimeUnitType`
- **Required:** no
- **Default:** `"day"`
- **Meaning:** The largest unit the clock fields may carry into. Months and years are not created unless `relativeTo` is set. With `"week"`, days carry into weeks, so 10 days becomes 1 week and 3 days.

### `relativeTo`

- **Type:** `DateInputType`
- **Required:** no
- **Default:**
- **Meaning:** The instant used when balancing on the calendar. Without it, a day is 24 hours and months and years are left unchanged. With it, the duration is added to that instant and read back, so months and years balance on the calendar in `timeZone`.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
normalizeDuration({ duration: { minutes: 90 } }); // { hours: 1, minutes: 30 }
normalizeDuration({ duration: { hours: 26 } }); // { days: 1, hours: 2 }
```

## Edge cases

Months and years are left as they are when `relativeTo` is omitted. A negative duration keeps its sign.

## Related

- [`addDurations`](../add-durations/add-durations.md)
- [`formatDurationCompact`](../format-duration-compact/format-duration-compact.md)
