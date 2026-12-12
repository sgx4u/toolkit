# `getNextClosingTime`

Returns the next time a weekly schedule closes.

## Import

```ts
import { getNextClosingTime } from "@sgx4u/date-time";
```

## Signature

```ts
function getNextClosingTime(
    getNextClosingTimeArguments: GetNextClosingTimeArgumentsType,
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
import { getNextClosingTime } from "@sgx4u/date-time";

getNextClosingTime({
    date: "2026-11-26T12:00:00Z",
    schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
    timeZone: "UTC",
})?.toISOString();
// "2026-11-26T17:00:00.000Z"

getNextClosingTime({
    date: "2026-11-26T08:00:00Z",
    schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
    timeZone: "UTC",
})?.toISOString();
// "2026-11-26T17:00:00.000Z"

getNextClosingTime({
    date: "2026-11-26T18:00:00Z",
    schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
    timeZone: "UTC",
})?.toISOString();
// "2026-12-03T17:00:00.000Z"
```

## Edge cases

WeekdayType keys are ISO numbers, so `4` is Thursday. When the instant is open, the result is the end of the current open stretch. When it is closed, the result is the end of the next open stretch. Ranges that touch are one stretch, so a schedule open all week has no closing. The search stops after 400 days and returns `undefined` when the schedule does not close. A range whose end is not after its start continues past midnight, and stops at midnight when the next day is a closure. A `date` that is not real returns `undefined`. A `schedule` that is not a weekly schedule, with a range that is not a range of times of day, a weekday outside 1 to 7, or a closure that is not a real calendar date, throws `TypeError` or `RangeError` with its path, such as `schedule.hours[4][0]`. A window is read on the wall clock. A boundary that a clock change skips moves to the end of the gap, so a window inside the gap is empty. A boundary in a repeated hour is its earlier occurrence.

## Related

- [`getNextOpeningTime`](../get-next-opening-time/get-next-opening-time.md)
- [`isOpenAt`](../is-open-at/is-open-at.md)
- [`isWithinBusinessHours`](../is-within-business-hours/is-within-business-hours.md)
