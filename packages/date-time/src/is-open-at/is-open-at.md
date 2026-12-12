# `isOpenAt`

Reports whether a weekly schedule is open at a date.

## Import

```ts
import { isOpenAt } from "@sgx4u/date-time";
```

## Signature

```ts
function isOpenAt(isOpenAtArguments: IsOpenAtArgumentsType): boolean;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant to test.

### `schedule`

- **Type:** `WeeklyScheduleType`
- **Required:** yes
- **Default:**
- **Meaning:** Weekly hours and optional closures.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:**
- **Meaning:** Zone used to read the schedule.

## Examples

```ts
import { isOpenAt } from "@sgx4u/date-time";

isOpenAt({
    date: "2026-11-26T12:00:00Z",
    schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
    timeZone: "UTC",
});
// true

isOpenAt({
    date: "2026-11-26T08:00:00Z",
    schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
    timeZone: "UTC",
});
// false

isOpenAt({
    date: "2026-11-26T17:00:00Z",
    schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
    timeZone: "UTC",
});
// false
```

## Edge cases

The end of a range is excluded. A range whose end is not after its start continues past midnight. A closure removes that calendar day and the overnight range that starts on it, so the range stops at midnight when the next day is a closure. WeekdayType `4` is Thursday. A value that is not a real date returns `false`. A `schedule` that is not a weekly schedule, with a range that is not a range of times of day, a weekday outside 1 to 7, or a closure that is not a real calendar date, throws `TypeError` or `RangeError` with its path, such as `schedule.hours[4][0]`. A window is read on the wall clock. A boundary that a clock change skips moves to the end of the gap, so a window inside the gap is empty. A boundary in a repeated hour is its earlier occurrence.

## Related

- [`getNextOpeningTime`](../get-next-opening-time/get-next-opening-time.md)
- [`getNextClosingTime`](../get-next-closing-time/get-next-closing-time.md)
- [`isWithinBusinessHours`](../is-within-business-hours/is-within-business-hours.md)
