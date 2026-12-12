# `getNextBusinessHoursStart`

Returns the date itself when it is inside working hours, otherwise the next opening.

## Import

```ts
import { getNextBusinessHoursStart } from "@sgx4u/date-time";
```

## Signature

```ts
function getNextBusinessHoursStart(
    getNextBusinessHoursStartArguments: GetNextBusinessHoursStartArgumentsType,
): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to measure from.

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
import { getNextBusinessHoursStart } from "@sgx4u/date-time";

getNextBusinessHoursStart({
    date: "2026-11-26T08:00:00Z",
    timeZone: "UTC",
}).toISOString();
// "2026-11-26T09:00:00.000Z"

getNextBusinessHoursStart({
    date: "2026-11-26T12:00:00Z",
    timeZone: "UTC",
}).toISOString();
// "2026-11-26T12:00:00.000Z"

getNextBusinessHoursStart({
    date: "2026-11-26T17:00:00Z",
    timeZone: "UTC",
}).toISOString();
// "2026-11-27T09:00:00.000Z"
```

## Edge cases

The default window is 09:00–17:00 and the end is excluded, so 17:00 is already closed. An instant inside the window is returned unchanged. Weekends and holidays are skipped. A window that continues past midnight stops at midnight when the next day is closed. A date that is not usable returns `undefined`. Invalid `workingDays`, `businessHours`, `holidays`, or `timeZone` throws, and the calendar is checked before the dates. A `holidays` entry that is not a date or `{ date, name? }` throws `TypeError`, and one that is not a real date throws `RangeError`, with its position in the message, such as `holidays[0]`. An empty `workingDays` throws `RangeError`. A window is read on the wall clock. A boundary that a clock change skips moves to the end of the gap, so a window inside the gap is empty. A boundary in a repeated hour is its earlier occurrence.

## Related

- [`isWithinBusinessHours`](../is-within-business-hours/is-within-business-hours.md)
- [`getNextBusinessDay`](../get-next-business-day/get-next-business-day.md)
- [`getNextOpeningTime`](../get-next-opening-time/get-next-opening-time.md)
