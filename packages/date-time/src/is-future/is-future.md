# `isFuture`

Reports whether a date is strictly after now.

## Import

```ts
import { isFuture } from "@sgx4u/date-time";
```

## Signature

```ts
function isFuture(isFutureArguments: IsFutureArgumentsType): boolean;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to test.

### `now`

- **Type:** `DateInputType`
- **Required:** no
- **Default:**
- **Meaning:** The instant to use instead of the current time.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
import { isFuture } from "@sgx4u/date-time";

isFuture({ date: "2027-01-01T00:00:00Z", now: "2026-01-01T00:00:00Z" });
// true

isFuture({ date: "2026-01-01T00:00:00Z", now: "2026-01-01T00:00:00Z" });
// false

isFuture({ date: "2025-01-01T00:00:00Z", now: "2026-01-01T00:00:00Z" });
// false
```

## Edge cases

Equal to `now` returns `false`. `now` defaults to the current time, read on each call. A value that is not a real date returns `false`. An unusable `timeZone` throws `RangeError`.

## Related

- [`isPast`](../is-past/is-past.md)
- [`isWithinNext`](../is-within-next/is-within-next.md)
- [`getRelativeTimeParts`](../get-relative-time-parts/get-relative-time-parts.md)
