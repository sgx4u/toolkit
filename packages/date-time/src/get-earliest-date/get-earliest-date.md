# `getEarliestDate`

Returns the earliest date in a list.

## Import

```ts
import { getEarliestDate } from "@sgx4u/date-time";
```

## Signature

```ts
function getEarliestDate(
    getEarliestDateArguments: GetEarliestDateArgumentsType,
): Date | undefined;
```

## Parameters

### `dates`

- **Type:** `readonly DateInputType[]`
- **Required:** yes
- **Default:**
- **Meaning:** The dates to search.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
import { getEarliestDate } from "@sgx4u/date-time";

getEarliestDate({
    dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
})?.toISOString();
// "2024-01-01T00:00:00.000Z"

getEarliestDate({
    dates: ["2024-06-01T00:00:00Z", 1_700_000_000_000, "2024-01-01T00:00:00Z"],
})?.toISOString();
// "2023-11-14T22:13:20.000Z"

getEarliestDate({ dates: [] });
// undefined
```

## Edge cases

An empty list and an entry that is not a real date return `undefined`. A `dates` value that is not an array throws `TypeError`. An unusable `timeZone` throws `RangeError`.

## Related

- [`getLatestDate`](../get-latest-date/get-latest-date.md)
- [`isBefore`](../is-before/is-before.md)
- [`isSameInstant`](../is-same-instant/is-same-instant.md)
