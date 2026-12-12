# `isWithinBusinessHours`

Reports whether a date is inside working hours on a business day.

## Import

```ts
import { isWithinBusinessHours } from "@sgx4u/date-time";
```

## Signature

```ts
function isWithinBusinessHours(
    isWithinBusinessHoursArguments: IsWithinBusinessHoursArgumentsType,
): boolean;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to test.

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
import { isWithinBusinessHours } from "@sgx4u/date-time";

isWithinBusinessHours({ date: "2026-11-26T12:00:00Z", timeZone: "UTC" });
// true

isWithinBusinessHours({ date: "2026-11-26T09:00:00Z", timeZone: "UTC" });
// true

isWithinBusinessHours({ date: "2026-11-26T17:00:00Z", timeZone: "UTC" });
// false

isWithinBusinessHours({ date: "2026-11-28T12:00:00Z", timeZone: "UTC" });
// false
```

## Edge cases

The default window is 09:00–17:00. The start is included and the end is excluded. Weekends and holidays are closed even during those clock hours. A window that continues past midnight stops at midnight when the next day is closed, so a Friday night window is closed on Saturday morning. A value that is not a real date returns `false`. Invalid `workingDays`, `businessHours`, `holidays`, or `timeZone` throws, and the calendar is checked before the dates. A `holidays` entry that is not a date or `{ date, name? }` throws `TypeError`, and one that is not a real date throws `RangeError`, with its position in the message, such as `holidays[0]`. An empty `workingDays` throws `RangeError`. A window is read on the wall clock. A boundary that a clock change skips moves to the end of the gap, so a window inside the gap is empty. A boundary in a repeated hour is its earlier occurrence.

## Related

- [`isBusinessDay`](../is-business-day/is-business-day.md)
- [`getNextBusinessHoursStart`](../get-next-business-hours-start/get-next-business-hours-start.md)
- [`isOpenAt`](../is-open-at/is-open-at.md)
