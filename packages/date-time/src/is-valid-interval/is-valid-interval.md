# `isValidInterval`

Reports whether a value is a half-open interval.

## Import

```ts
import { isValidInterval } from "@sgx4u/date-time";
```

## Signature

```ts
function isValidInterval(
    value: unknown,
    options?: TimeZoneOptionsType,
): value is IntervalType;
```

## Parameters

### `value`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** Any value.

### `options.timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
import { isValidInterval } from "@sgx4u/date-time";

isValidInterval({ start: new Date(0), end: new Date(1) });
// true

isValidInterval({ start: new Date(0), end: new Date(0) });
// true

isValidInterval({ start: new Date(1), end: new Date(0) });
// false
```

## Edge cases

A date-only side is midnight in `options.timeZone`, so it can decide whether the end is before the start. An unusable `timeZone` throws `RangeError`; any other bad value returns `false`. Both sides must be real dates, and `end` must not be before `start`. `start` equal to `end` is an empty interval and is valid.

## Related

- [`isWithinInterval`](../is-within-interval/is-within-interval.md)
- [`getIntervalIntersection`](../get-interval-intersection/get-interval-intersection.md)
- [`mergeIntervals`](../merge-intervals/merge-intervals.md)
