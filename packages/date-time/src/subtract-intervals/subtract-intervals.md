# `subtractIntervals`

Returns the parts of the source interval that `removed` does not cover.

## Import

```ts
import { subtractIntervals } from "@sgx4u/date-time";
```

## Signature

```ts
function subtractIntervals(
    subtractIntervalsArguments: SubtractIntervalsArgumentsType,
): IntervalType[] | undefined;
```

## Parameters

### `start`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The inclusive start of the interval to cut.

### `end`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The exclusive end of the interval to cut.

### `removed`

- **Type:** `readonly IntervalType[]`
- **Required:** yes
- **Default:**
- **Meaning:** Intervals to take away from `start` through `end`.

## Examples

```ts
subtractIntervals({
    start: new Date(0),
    end: new Date(10),
    removed: [{ start: new Date(2), end: new Date(4) }],
});
// [
//   { start: new Date(0), end: new Date(2) },
//   { start: new Date(4), end: new Date(10) },
// ]

subtractIntervals({
    start: new Date(0),
    end: new Date(10),
    removed: [{ start: new Date(0), end: new Date(10) }],
});
// []

subtractIntervals({
    start: new Date(0),
    end: new Date(10),
    removed: [],
});
// [{ start: new Date(0), end: new Date(10) }]
```

## Edge cases

The pieces are sorted and half-open. Empty pieces are omitted. A removed interval that lies outside `source` leaves `source` whole, and one that starts after `source` ends cuts nothing. An empty removed interval covers nothing and cuts nothing. Overlapping removed intervals are merged before the cut. A `removed` that is not an array throws `TypeError`. A source or removed interval that is not usable, including one whose end is before its start, returns `undefined`. Intervals are instants, so the cut follows absolute time across a daylight-saving change.

## Related

- [`mergeIntervals`](../merge-intervals/merge-intervals.md) joins overlapping intervals.
- [`getIntervalGaps`](../get-interval-gaps/get-interval-gaps.md) returns the uncovered time between intervals.
- [`getIntervalIntersection`](../get-interval-intersection/get-interval-intersection.md) returns the shared part of two intervals.
