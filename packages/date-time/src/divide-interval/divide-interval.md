# `divideInterval`

Splits an interval into equal parts.

## Import

```ts
import { divideInterval } from "@sgx4u/date-time";
```

## Signature

```ts
function divideInterval(
    divideIntervalArguments: DivideIntervalArgumentsType,
): IntervalType[] | undefined;
```

## Parameters

### `interval`

- **Type:** `IntervalType`
- **Required:** yes
- **Default:**
- **Meaning:** The interval to divide.

### `partCount`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** How many parts to make. It must be a positive integer.

## Examples

```ts
divideInterval({
    interval: { start: new Date(0), end: new Date(10) },
    partCount: 2,
}).map((part) => [part.start.getTime(), part.end.getTime()]);
// [[0, 5], [5, 10]]

divideInterval({
    interval: { start: new Date(0), end: new Date(10) },
    partCount: 3,
}).map((part) => [part.start.getTime(), part.end.getTime()]);
// [[0, 4], [4, 7], [7, 10]]
```

## Edge cases

Part lengths differ by at most one millisecond. Extra milliseconds go to the earlier parts. `partCount` must be an integer from 1 to 100000; an integer outside that range throws `RangeError` before the interval is read. A `partCount` that is not an integer, or an interval that is not usable, returns `undefined`. An empty interval is split into empty parts.

## Related

- [`splitInterval`](../split-interval/split-interval.md) cuts an interval on a unit boundary.
- [`getIntervalDuration`](../get-interval-duration/get-interval-duration.md) returns the length of an interval.
