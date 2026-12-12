# `mergeIntervals`

Returns the sorted union of intervals, with overlaps joined.

## Import

```ts
import { mergeIntervals } from "@sgx4u/date-time";
```

## Signature

```ts
function mergeIntervals(
    mergeIntervalsArguments: MergeIntervalsArgumentsType,
): IntervalType[] | undefined;
```

## Parameters

### `intervals`

- **Type:** `readonly IntervalInputType[]`
- **Required:** yes
- **Default:**
- **Meaning:** The intervals to combine.

### `mergeTouching`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Whether `[a, b)` and `[b, c)` become one interval.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
import { mergeIntervals } from "@sgx4u/date-time";

mergeIntervals({
    intervals: [
        { start: new Date(0), end: new Date(10) },
        { start: new Date(10), end: new Date(20) },
    ],
}).length;
// 1

mergeIntervals({
    intervals: [
        { start: new Date(0), end: new Date(10) },
        { start: new Date(10), end: new Date(20) },
    ],
    mergeTouching: false,
}).length;
// 2

mergeIntervals({
    intervals: [
        { start: new Date(10), end: new Date(20) },
        { start: new Date(0), end: new Date(15) },
    ],
})[0]?.end.getTime();
// 20
```

## Edge cases

A date-only string is midnight in `timeZone`. An unusable `timeZone` throws `RangeError`. The input array is not reordered. The result is sorted by start. An empty interval covers nothing, so it is dropped, whether or not it falls inside another interval. A value of `intervals` that is not an array throws `TypeError`. An interval that is not usable returns `undefined`.

## Related

- [`getIntervalGaps`](../get-interval-gaps/get-interval-gaps.md)
- [`getIntervalIntersection`](../get-interval-intersection/get-interval-intersection.md)
- [`isValidInterval`](../is-valid-interval/is-valid-interval.md)
