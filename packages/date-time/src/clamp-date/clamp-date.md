# `clampDate`

Limits a date to an inclusive range.

## Import

```ts
import { clampDate } from "@sgx4u/date-time";
```

## Signature

```ts
function clampDate(
    clampDateArguments: ClampDateArgumentsType,
): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to limit.

### `start`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** Inclusive start of the range.

### `end`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** Inclusive end of the range.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
clampDate({
    date: "2024-01-10T00:00:00Z",
    start: "2024-01-01T00:00:00Z",
    end: "2024-01-05T00:00:00Z",
})?.toISOString();
// "2024-01-05T00:00:00.000Z"
```

## Edge cases

`start` after `end`, or a value that is not a real date, returns `undefined`. An unusable `timeZone` throws `RangeError`. The inputs are not mutated. A date already inside the range is returned as its own instant.

## Related

- [`isWithinInterval`](../is-within-interval/is-within-interval.md) tests a half-open interval.
- [`compareDates`](../compare-dates/compare-dates.md) orders two instants.
