# `isWithinInterval`

Reports whether a date is inside a half-open interval.

## Import

```ts
import { isWithinInterval } from "@sgx4u/date-time";
```

## Signature

```ts
function isWithinInterval(
    isWithinIntervalArguments: IsWithinIntervalArgumentsType,
): boolean;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to test.

### `interval`

- **Type:** `IntervalInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The half-open interval.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset. A date-only string is midnight in this zone.

## Examples

```ts
import { isWithinInterval } from "@sgx4u/date-time";

isWithinInterval({
    date: "2026-01-01T12:00:00Z",
    interval: {
        start: new Date("2026-01-01T00:00:00Z"),
        end: new Date("2026-01-02T00:00:00Z"),
    },
});
// true

isWithinInterval({
    date: "2026-01-01T00:00:00Z",
    interval: {
        start: new Date("2026-01-01T00:00:00Z"),
        end: new Date("2026-01-02T00:00:00Z"),
    },
});
// true

isWithinInterval({
    date: "2026-01-02T00:00:00Z",
    interval: {
        start: new Date("2026-01-01T00:00:00Z"),
        end: new Date("2026-01-02T00:00:00Z"),
    },
});
// false
```

## Edge cases

A date-only string is midnight in `timeZone`. An unusable `timeZone` throws `RangeError`. The start is included and the end is excluded: `start <= date < end`, so an empty interval contains nothing. An interval that is not usable, including one whose end is before its start, returns `false`. A value that is not a real date returns `false`.

## Related

- [`isValidInterval`](../is-valid-interval/is-valid-interval.md)
- [`getIntervalIntersection`](../get-interval-intersection/get-interval-intersection.md)
- [`isBetween`](../is-between/is-between.md)
