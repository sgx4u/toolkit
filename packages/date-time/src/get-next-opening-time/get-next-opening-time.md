# `getNextOpeningTime`

Returns the next time a weekly schedule opens.

## Import

```ts
import { getNextOpeningTime } from "@sgx4u/date-time";
```

## Signature

```ts
function getNextOpeningTime(
    getNextOpeningTimeArguments: GetNextOpeningTimeArgumentsType,
): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant to search from.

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
import { getNextOpeningTime } from "@sgx4u/date-time";

getNextOpeningTime({
    date: "2026-11-26T08:00:00Z",
    schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
    timeZone: "UTC",
})?.toISOString();
// "2026-11-26T09:00:00.000Z"

getNextOpeningTime({
    date: "2026-11-26T12:00:00Z",
    schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
    timeZone: "UTC",
})?.toISOString();
// "2026-12-03T09:00:00.000Z"

getNextOpeningTime({
    date: "2026-11-27T12:00:00Z",
    schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
    timeZone: "UTC",
})?.toISOString();
// "2026-12-03T09:00:00.000Z"
```

## Edge cases

An instant that is already inside open hours is not returned, unless the open stretch starts exactly there. Ranges that touch, such as 09:00–12:00 and 12:00–17:00, or a range that ends at midnight and one that starts at midnight, are one open stretch. WeekdayType `4` is Thursday. The search covers 400 days from the day of `date`, the same for `getNextClosingTime`, and it returns `undefined` when the schedule never opens, or is open all week. A range whose end is not after its start continues past midnight, and stops at midnight when the next day is a closure. A closure removes that calendar day. A `date` that is not real returns `undefined`. A `schedule` that is not a weekly schedule, with a range that is not a range of times of day, a weekday outside 1 to 7, or a closure that is not a real calendar date, throws `TypeError` or `RangeError` with its path, such as `schedule.hours[4][0]`. A window is read on the wall clock. A boundary that a clock change skips moves to the end of the gap, so a window inside the gap is empty. A boundary in a repeated hour is its earlier occurrence.

## Related

- [`getNextClosingTime`](../get-next-closing-time/get-next-closing-time.md)
- [`isOpenAt`](../is-open-at/is-open-at.md)
- [`getNextBusinessHoursStart`](../get-next-business-hours-start/get-next-business-hours-start.md)
