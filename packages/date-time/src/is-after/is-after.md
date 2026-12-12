# `isAfter`

Reports whether `date` is strictly later than `reference`.

## Import

```ts
import { isAfter } from "@sgx4u/date-time";
```

## Signature

```ts
function isAfter(isAfterArguments: IsAfterArgumentsType): boolean;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to test.

### `reference`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to test against.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
import { isAfter } from "@sgx4u/date-time";

isAfter({
    date: "2024-01-02T00:00:00Z",
    reference: "2024-01-01T00:00:00Z",
});
// true

isAfter({
    date: "2024-01-01T00:00:00Z",
    reference: "2024-01-01T00:00:00Z",
});
// false

isAfter({
    date: "2024-01-01T00:00:00Z",
    reference: "2024-01-02T00:00:00Z",
});
// false
```

## Edge cases

Equal instants return `false`. A value that is not a real date returns `false`. An unusable `timeZone` throws `RangeError`.

## Related

- [`isBefore`](../is-before/is-before.md)
- [`isBetween`](../is-between/is-between.md)
- [`isSameInstant`](../is-same-instant/is-same-instant.md)
