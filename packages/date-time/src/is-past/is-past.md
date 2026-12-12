# `isPast`

Reports whether a date is strictly before now.

## Import

```ts
import { isPast } from "@sgx4u/date-time";
```

## Signature

```ts
function isPast(isPastArguments: IsPastArgumentsType): boolean;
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
import { isPast } from "@sgx4u/date-time";

isPast({ date: "2020-01-01T00:00:00Z", now: "2026-01-01T00:00:00Z" });
// true

isPast({ date: "2026-01-01T00:00:00Z", now: "2026-01-01T00:00:00Z" });
// false

isPast({ date: "2027-01-01T00:00:00Z", now: "2026-01-01T00:00:00Z" });
// false
```

## Edge cases

Equal to `now` returns `false`. `now` defaults to the current time, read on each call. A value that is not a real date returns `false`. An unusable `timeZone` throws `RangeError`.

## Related

- [`isFuture`](../is-future/is-future.md)
- [`isWithinLast`](../is-within-last/is-within-last.md)
- [`getRelativeTimeParts`](../get-relative-time-parts/get-relative-time-parts.md)
