# `formatUtcOffset`

Formats a UTC offset in minutes.

## Import

```ts
import { formatUtcOffset } from "@sgx4u/date-time";
```

## Signature

```ts
function formatUtcOffset(
    formatUtcOffsetArguments: FormatUtcOffsetArgumentsType,
): string | undefined;
```

## Parameters

### `offsetMinutes`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Minutes east of UTC. A fraction is kept in the minutes.

### `style`

- **Type:** `"short" | "extended" | "basic"`
- **Required:** no
- **Default:** `"extended"`
- **Meaning:** `extended` is `+05:30`, `basic` is `+0530`, and `short` drops a leading zero.

### `useZForZero`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Whether a zero offset is `Z`.

## Examples

```ts
formatUtcOffset({ offsetMinutes: 330 });
// "+05:30"

formatUtcOffset({ offsetMinutes: 0 });
// "+00:00"

formatUtcOffset({ offsetMinutes: 0, useZForZero: true });
// "Z"

formatUtcOffset({ offsetMinutes: -90, style: "short" });
// "-1:30"
```

## Edge cases

A fraction is rounded to the nearest whole minute: `-332.4` is `"-05:32"` and `119.6` is `"+02:00"`. `basic` writes `330` as `"+0530"`. `short` drops a zero minute part, so `300` is `"+5"` and `-300` is `"-5"`. A value that is not a finite number returns `undefined`, and so does an offset that rounds to 24 hours or more either way, such as `1440` and `1439.6`. An unknown `style` throws `RangeError`, even when `offsetMinutes` is not a number.

## Related

- [`parseUtcOffset`](../parse-utc-offset/parse-utc-offset.md) reads offset text into minutes.
- [`getUtcOffset`](../get-utc-offset/get-utc-offset.md) returns the offset of a zone at an instant.
- [`formatTimeZoneName`](../format-time-zone-name/format-time-zone-name.md) returns the localized zone name.
