# `findClosestDate`

Returns the candidate nearest to a target.

## Import

```ts
import { findClosestDate } from "@sgx4u/date-time";
```

## Signature

```ts
function findClosestDate(
    findClosestDateArguments: FindClosestDateArgumentsType,
): Date | undefined;
```

## Parameters

### `target`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant to approach.

### `candidates`

- **Type:** `readonly DateInputType[]`
- **Required:** yes
- **Default:**
- **Meaning:** The dates to search. The array is not reordered.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
findClosestDate({
    target: "2024-01-01T12:00:00Z",
    candidates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"],
})?.toISOString();
// "2024-01-01T00:00:00.000Z"

findClosestDate({ target: "2024-01-01T00:00:00Z", candidates: [] });
// undefined
```

## Edge cases

On a tie the earlier candidate wins. When two candidates are the same instant, the first one in the list wins. An empty list and a `target` or candidate that is not a real date return `undefined`. A `candidates` value that is not an array throws `TypeError`. The array is not reordered. An unusable `timeZone` throws `RangeError`.

## Related

- [`findClosestDateIndex`](../find-closest-date-index/find-closest-date-index.md) returns the index of that candidate.
- [`getEarliestDate`](../get-earliest-date/get-earliest-date.md) returns the earliest instant in a list.
- [`compareDates`](../compare-dates/compare-dates.md) orders two instants.
