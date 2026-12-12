# `differenceInBusinessHours`

Returns the working hours between two dates.

## Import

```ts
import { differenceInBusinessHours } from "@sgx4u/date-time";
```

## Signature

```ts
function differenceInBusinessHours(
    differenceInBusinessHoursArguments: DifferenceInBusinessHoursArgumentsType,
): number | undefined;
```

## Parameters

### `later`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The end date.

### `earlier`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The start date.

### `workingDays`

- **Type:** `readonly WeekdayType[]`
- **Required:** no
- **Default:** `[1, 2, 3, 4, 5]`
- **Meaning:** ISO weekdays that count as business days. Every other weekday is a weekend.

### `holidays`

- **Type:** `readonly (ConfiguredHolidayType | DateInputType)[]`
- **Required:** no
- **Default:** `[]`
- **Meaning:** Dates that are closed.

### `businessHours`

- **Type:** `readonly TimeRangeType[]`
- **Required:** no
- **Default:** `[{ start: "09:00", end: "17:00" }]`
- **Meaning:** Working windows for a business day. An empty list means the whole day.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone.
- **Meaning:** IANA time zone or fixed offset the calendar uses.

## Examples

```ts
differenceInBusinessHours({
    later: "2026-11-27T10:00:00Z",
    earlier: "2026-11-26T16:00:00Z",
    timeZone: "UTC",
});
// 2

differenceInBusinessHours({
    later: "2026-11-26T09:00:00Z",
    earlier: "2026-11-26T08:00:00Z",
    timeZone: "UTC",
});
// 0

differenceInBusinessHours({
    later: "2024-02-29T10:00:00Z",
    earlier: "2024-02-29T09:30:00Z",
    timeZone: "UTC",
});
// 0.5
```

## Edge cases

Only time inside working hours counts. Time before the window, after it, or on a weekend is zero. A window that continues past midnight stops at midnight when the next day is closed. The result is fractional and is negative when `later` is before `earlier`. A span with more than 25000 working days throws `RangeError` at once. A date that is not usable returns `undefined`. Invalid `workingDays`, `businessHours`, `holidays`, or `timeZone` throws, and the calendar is checked before the dates. A `holidays` entry that is not a date or `{ date, name? }` throws `TypeError`, and one that is not a real date throws `RangeError`, with its position in the message, such as `holidays[0]`. An empty `workingDays` throws `RangeError`. A window is read on the wall clock. A boundary that a clock change skips moves to the end of the gap, so a window inside the gap is empty. A boundary in a repeated hour is its earlier occurrence.

## Related

- [`addBusinessHours`](../add-business-hours/add-business-hours.md) adds a clock duration of working time.
- [`differenceInBusinessDays`](../difference-in-business-days/difference-in-business-days.md) counts business days.
- [`isWithinBusinessHours`](../is-within-business-hours/is-within-business-hours.md) reports whether an instant is inside an open window.
