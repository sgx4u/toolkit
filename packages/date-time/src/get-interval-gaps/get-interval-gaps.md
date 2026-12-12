# `getIntervalGaps`

Returns the uncovered time between intervals.

## Import

```ts
import { getIntervalGaps } from "@sgx4u/date-time";
```

## Signature

```ts
function getIntervalGaps(
    getIntervalGapsArguments: GetIntervalGapsArgumentsType,
): IntervalType[] | undefined;
```

## Parameters

### `intervals`

- **Type:** `readonly IntervalType[]`
- **Required:** yes
- **Default:**
- **Meaning:** The covered intervals.

### `within`

- **Type:** `IntervalType`
- **Required:** no
- **Default:**
- **Meaning:** An optional window to measure inside.

## Examples

```ts
import { getIntervalGaps } from "@sgx4u/date-time";

getIntervalGaps({
    intervals: [
        { start: new Date(0), end: new Date(5) },
        { start: new Date(10), end: new Date(15) },
    ],
}).map((gap) => [gap.start.getTime(), gap.end.getTime()]);
// [[5, 10]]

getIntervalGaps({
    intervals: [{ start: new Date(5), end: new Date(10) }],
    within: {
        start: new Date(0),
        end: new Date(20),
    },
}).map((gap) => [gap.start.getTime(), gap.end.getTime()]);
// [[0, 5], [10, 20]]

getIntervalGaps({
    intervals: [
        { start: new Date(0), end: new Date(10) },
        { start: new Date(10), end: new Date(20) },
    ],
}).length;
// 0
```

## Edge cases

An empty interval covers nothing, so it leaves a gap where it sits. A covered interval that starts after `within` ends does not change the gaps inside `within`. An interval that is not usable, in the list or as `within`, returns `undefined`. A non-array `intervals` throws `TypeError`.

## Related

- [`mergeIntervals`](../merge-intervals/merge-intervals.md)
- [`getIntervalIntersection`](../get-interval-intersection/get-interval-intersection.md)
- [`isWithinInterval`](../is-within-interval/is-within-interval.md)
