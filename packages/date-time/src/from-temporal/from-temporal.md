# `fromTemporal`

Returns a `Date` from a Temporal instant or zoned date-time.

## Import

```ts
import { fromTemporal } from "@sgx4u/date-time";
```

## Signature

```ts
function fromTemporal(value: TemporalInstantLikeType): Date | undefined;
```

## Parameters

### `value`

- **Type:** `TemporalInstantLikeType`
- **Required:** yes
- **Default:**
- **Meaning:** An object with `epochMilliseconds`.

## Examples

```ts
fromTemporal({ epochMilliseconds: 0 })?.toISOString();
// "1970-01-01T00:00:00.000Z"
```

## Edge cases

An object without a finite `epochMilliseconds`, or with one outside the range `Date` can store, returns `undefined`.

## Related

- [`toTemporalInstant`](../to-temporal-instant/to-temporal-instant.md) reads the epoch milliseconds back out.
