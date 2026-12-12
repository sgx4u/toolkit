# `splitInterval`

Splits an interval into consecutive pieces of `step`.

## Import

```ts
import { splitInterval } from "@sgx4u/date-time";
```

## Signature

```ts
function splitInterval(
    splitIntervalArguments: SplitIntervalArgumentsType,
): IntervalType[] | undefined;
```

## Parameters

### `start`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The inclusive start of the half-open interval to split.

### `end`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The exclusive end of the half-open interval to split.

### `step`

- **Type:** `DurationType`
- **Required:** yes
- **Default:**
- **Meaning:** A positive duration for each piece except the last.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
splitInterval({
    start: new Date(0),
    end: new Date(10),
    step: { milliseconds: 4 },
});
// [
//   { start: new Date(0), end: new Date(4) },
//   { start: new Date(4), end: new Date(8) },
//   { start: new Date(8), end: new Date(10) },
// ]

splitInterval({
    start: new Date(0),
    end: new Date(0),
    step: { milliseconds: 4 },
});
// []

splitInterval({
    start: new Date("2026-01-31T00:00:00Z"),
    end: new Date("2026-03-15T00:00:00Z"),
    step: { months: 1 },
    timeZone: "UTC",
})?.map((piece) => [piece.start.toISOString(), piece.end.toISOString()]);
// [
//   ["2026-01-31T00:00:00.000Z", "2026-02-28T00:00:00.000Z"],
//   ["2026-02-28T00:00:00.000Z", "2026-03-15T00:00:00.000Z"],
// ]
```

## Edge cases

Piece `n` starts at `start` plus `n` steps, so a month step from January 31 gives February 28 or 29, then March 31, then April 30. The last piece is shorter when the interval does not divide evenly, and an empty remainder is not emitted. An empty interval returns `[]`. An end before the start, a date that is not real, or a `step` that is not a duration returns `undefined`. A zero, negative, or sub-millisecond step, an unusable `timeZone`, or more than 100000 pieces throws `RangeError`; the options are checked before the dates. A date-only `start` or `end` is midnight in `timeZone`.

Hours and smaller units are elapsed time. Days, weeks, months, and years step on the wall clock in `timeZone`. One calendar day across the 2024 spring-forward in `America/New_York` is 23 hours, and a step that lands in a skipped wall time moves forward by the gap, as `addDuration` does: the piece that starts at `2024-03-09T14:00:00.000Z` ends at `2024-03-10T13:00:00.000Z`. A day that the zone skips whole, such as 30 December 2011 in `Pacific/Apia`, has no piece.

## Related

- [`divideInterval`](../divide-interval/divide-interval.md) splits an interval into equal parts.
- [`listDatesInInterval`](../list-dates-in-interval/list-dates-in-interval.md) lists the dates inside an interval.
- [`getIntervalDuration`](../get-interval-duration/get-interval-duration.md) returns the length of an interval.
