# `sortDates`

Returns a new array of dates in time order.

## Import

```ts
import { sortDates } from "@sgx4u/date-time";
```

## Signature

```ts
function sortDates(
    sortDatesArguments: SortDatesArgumentsType,
): Date[] | undefined;
```

## Parameters

### `dates`

- **Type:** `readonly DateInputType[]`
- **Required:** yes
- **Default:**
- **Meaning:** The dates to sort.

### `order`

- **Type:** `"ascending" | "descending"`
- **Required:** no
- **Default:** `"ascending"`
- **Meaning:** Oldest first, or newest first.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
sortDates({ dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"] })?.map(
    (date) => date.toISOString(),
);
// ["2024-01-01T00:00:00.000Z", "2024-01-02T00:00:00.000Z"]

sortDates({
    dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
    order: "descending",
})?.[0]?.toISOString();
// "2024-01-02T00:00:00.000Z"

sortDates({ dates: [] })?.length;
// 0
```

## Edge cases

The input array stays in its original order. Each result is a new `Date`. Equal instants keep their original relative order. An entry that is not a real date returns `undefined`. A `dates` value that is not an array throws `TypeError`. An unknown `order` or unusable `timeZone` throws `RangeError`. Ordering compares absolute instants.

## Related

- [`compareDates`](../compare-dates/compare-dates.md) compares two dates for `Array#sort`.
- [`getEarliestDate`](../get-earliest-date/get-earliest-date.md) returns the earliest date in a list.
- [`removeDuplicateDates`](../remove-duplicate-dates/remove-duplicate-dates.md) keeps the first date of each unit.
