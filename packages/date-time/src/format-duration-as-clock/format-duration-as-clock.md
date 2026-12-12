# `formatDurationAsClock`

Formats a duration as `H:mm:ss` for a timer.

## Import

```ts
import { formatDurationAsClock } from "@sgx4u/date-time";
```

## Signature

```ts
function formatDurationAsClock(
    formatDurationAsClockArguments: FormatDurationAsClockArgumentsType,
): string | undefined;
```

## Parameters

### `duration`

- **Type:** `number | DurationType`
- **Required:** yes
- **Default:**
- **Meaning:** A duration or a millisecond count.

### `alwaysShowHours`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Whether a zero hour field is kept.

### `showMilliseconds`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Whether milliseconds are appended.

## Examples

```ts
formatDurationAsClock({ duration: { hours: 1, minutes: 2, seconds: 3 } });
// "01:02:03"

formatDurationAsClock({ duration: 0 });
// "00:00:00"

formatDurationAsClock({
    duration: { minutes: 1, seconds: 2, milliseconds: 3 },
    alwaysShowHours: false,
    showMilliseconds: true,
});
// "01:02.003"

formatDurationAsClock({ duration: -3_661_000 });
// "-01:01:01"
```

## Edge cases

Hours are padded to two digits. Hours beyond 99 print in full, so 100 hours is `"100:01:02"`. A negative duration has a leading `-`. One day is `"24:00:00"`. Years and months have no fixed length, so a duration with them returns `undefined` instead of dropping them. A value that is not a duration, a string, `NaN`, or `Infinity` returns `undefined`.

## Related

- [`formatDurationCompact`](../format-duration-compact/format-duration-compact.md) writes compact unit symbols.
- [`formatDuration`](../format-duration/format-duration.md) writes localized unit names.
