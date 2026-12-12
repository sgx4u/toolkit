# `isTimeOfDayInRange`

Reports whether a time falls in a daily range.

## Import

```ts
import { isTimeOfDayInRange } from "@sgx4u/date-time";
```

## Signature

```ts
function isTimeOfDayInRange(
    isTimeOfDayInRangeArguments: IsTimeOfDayInRangeArgumentsType,
): boolean;
```

## Parameters

### `time`

- **Type:** `TimeOfDayType`
- **Required:** yes
- **Default:**
- **Meaning:** The time to test.

### `range`

- **Type:** `TimeRangeType`
- **Required:** yes
- **Default:**
- **Meaning:** The start and end, as text or a time of day.

### `includeEnd`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Whether the end instant of the range counts.

## Examples

```ts
import { isTimeOfDayInRange } from "@sgx4u/date-time";

isTimeOfDayInRange({
    time: { hour: 23, minute: 0, second: 0, millisecond: 0 },
    range: { start: "22:00", end: "06:00" },
});
// true

isTimeOfDayInRange({
    time: { hour: 6, minute: 0, second: 0, millisecond: 0 },
    range: { start: "22:00", end: "06:00" },
});
// false

isTimeOfDayInRange({
    time: { hour: 6, minute: 0, second: 0, millisecond: 0 },
    range: { start: "22:00", end: "06:00" },
    includeEnd: true,
});
// true
```

## Edge cases

A range whose end is not after its start continues past midnight. `22:00`–`06:00` contains 23:00 and 05:00. The end is excluded unless `includeEnd` is `true`. A `time` that is not a time of day returns `false`. A `range` or bound that cannot be read throws a `TypeError`.

## Related

- [`getTimeOfDay`](../get-time-of-day/get-time-of-day.md)
- [`isOpenAt`](../is-open-at/is-open-at.md)
- [`isWithinBusinessHours`](../is-within-business-hours/is-within-business-hours.md)
