# `createInterval`

Builds a half-open interval.

## Import

```ts
import { createInterval } from "@sgx4u/date-time";
```

## Signature

```ts
function createInterval(
    createIntervalArguments: CreateIntervalArgumentsType,
): IntervalType | undefined;
```

## Parameters

### `start`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The first instant, included.

### `end`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant where the interval stops, excluded.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
const interval = createInterval({
    start: "2026-01-01T00:00:00Z",
    end: "2026-01-02T00:00:00Z",
});
interval?.start.toISOString(); // "2026-01-01T00:00:00.000Z"
```

## Edge cases

A date-only string is midnight in `timeZone`. An unusable `timeZone` throws `RangeError`. `start` equal to `end` is empty and valid. `end` before `start` or a side that is not a real date returns `undefined`. The returned `Date` objects are new; the inputs are not mutated.

## Related

- [`isValidInterval`](../is-valid-interval/is-valid-interval.md) reports whether an interval is usable.
- [`isWithinInterval`](../is-within-interval/is-within-interval.md) tests an instant against `[start, end)`.
