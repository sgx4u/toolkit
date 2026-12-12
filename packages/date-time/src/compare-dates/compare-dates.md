# `compareDates`

Compares two instants.

## Import

```ts
import { compareDates } from "@sgx4u/date-time";
```

## Signature

```ts
function compareDates(
    compareDatesArguments: CompareDatesArgumentsType,
): -1 | 0 | 1 | undefined;
```

## Parameters

### `first`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The first date.

### `second`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The second date.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
compareDates({
    first: "2024-01-02T00:00:00Z",
    second: "2024-01-01T00:00:00Z",
});
// 1

compareDates({
    first: "2024-06-15T12:00:00.000Z",
    second: "2024-06-15T12:00:00.000Z",
});
// 0
```

## Edge cases

The result is `-1` when `first` is earlier, `1` when it is later, and `0` when the instants match. A value that is not a real date returns `undefined`. An unusable `timeZone` throws `RangeError`. Equal instants compare as `0` even when one is a `Date` and the other is an ISO string.

## Related

- [`isBefore`](../is-before/is-before.md) reports whether one instant is earlier.
- [`isAfter`](../is-after/is-after.md) reports whether one instant is later.
- [`sortDates`](../sort-dates/sort-dates.md) returns a new array in instant order.
