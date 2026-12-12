# `isBetween`

Reports whether `date` lies between `start` and `end`.

## Import

```ts
import { isBetween } from "@sgx4u/date-time";
```

## Signature

```ts
function isBetween(isBetweenArguments: IsBetweenArgumentsType): boolean;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to test.

### `start`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** One end of the range.

### `end`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The other end of the range.

### `includeStart`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Whether the start instant itself counts.

### `includeEnd`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Whether the end instant itself counts.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
import { isBetween } from "@sgx4u/date-time";

isBetween({
    date: "2024-01-02T00:00:00Z",
    start: "2024-01-01T00:00:00Z",
    end: "2024-01-03T00:00:00Z",
});
// true

isBetween({
    date: "2024-01-01T00:00:00Z",
    start: "2024-01-01T00:00:00Z",
    end: "2024-01-03T00:00:00Z",
    includeStart: false,
});
// false

isBetween({
    date: "2024-01-02T00:00:00Z",
    start: "2024-01-03T00:00:00Z",
    end: "2024-01-01T00:00:00Z",
});
// false
```

## Edge cases

A date-only string is midnight in `timeZone`. An unusable `timeZone` throws `RangeError`. Both ends are included unless the matching option is `false`. When `start` is after `end`, no instant is inside the range. A value that is not a real date returns `false`.

## Related

- [`isAfter`](../is-after/is-after.md)
- [`isBefore`](../is-before/is-before.md)
- [`isWithinInterval`](../is-within-interval/is-within-interval.md)
