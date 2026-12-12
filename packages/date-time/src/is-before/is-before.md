# `isBefore`

Reports whether `date` is strictly earlier than `reference`.

## Import

```ts
import { isBefore } from "@sgx4u/date-time";
```

## Signature

```ts
function isBefore(isBeforeArguments: IsBeforeArgumentsType): boolean;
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
import { isBefore } from "@sgx4u/date-time";

isBefore({ date: "2024-01-01T00:00:00Z", reference: "2024-01-02T00:00:00Z" });
// true

isBefore({ date: "2024-01-01T00:00:00Z", reference: "2024-01-01T00:00:00Z" });
// false

isBefore({ date: "2024-01-02T00:00:00Z", reference: "2024-01-01T00:00:00Z" });
// false
```

## Edge cases

Equal instants return `false`. A value that is not a real date returns `false`. An unusable `timeZone` throws `RangeError`.

## Related

- [`isAfter`](../is-after/is-after.md)
- [`isBetween`](../is-between/is-between.md)
- [`isSameInstant`](../is-same-instant/is-same-instant.md)
