# `getLatestDate`

Returns the latest date in a list.

## Import

```ts
import { getLatestDate } from "@sgx4u/date-time";
```

## Signature

```ts
function getLatestDate(
    getLatestDateArguments: GetLatestDateArgumentsType,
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
import { getLatestDate } from "@sgx4u/date-time";

getLatestDate({
    dates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"],
})?.toISOString();
// "2024-01-02T00:00:00.000Z"

getLatestDate({
    dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
})?.toISOString();
// "2024-01-02T00:00:00.000Z"

getLatestDate({ dates: [] });
// undefined
```

## Edge cases

An empty list and an entry that is not a real date return `undefined`. A `dates` value that is not an array throws `TypeError`. An unusable `timeZone` throws `RangeError`.

## Related

- [`getEarliestDate`](../get-earliest-date/get-earliest-date.md)
- [`isAfter`](../is-after/is-after.md)
- [`isSameInstant`](../is-same-instant/is-same-instant.md)
