# `getNextBusinessDay`

Returns the start of the next business day.

## Import

```ts
import { getNextBusinessDay } from "@sgx4u/date-time";
```

## Signature

```ts
function getNextBusinessDay(
    getNextBusinessDayArguments: GetNextBusinessDayArgumentsType,
): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to move from.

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
import { getNextBusinessDay } from "@sgx4u/date-time";

getNextBusinessDay({
    date: "2026-11-26T15:00:00Z",
    timeZone: "UTC",
}).toISOString();
// "2026-11-27T00:00:00.000Z"

getNextBusinessDay({
    date: "2026-11-27T15:00:00Z",
    timeZone: "UTC",
}).toISOString();
// "2026-11-30T00:00:00.000Z"

getNextBusinessDay({
    date: "2026-11-26T15:00:00Z",
    timeZone: "UTC",
    holidays: ["2026-11-27"],
}).toISOString();
// "2026-11-30T00:00:00.000Z"
```

## Edge cases

The current day is never returned, even when it is a business day. The default weekend is Saturday and Sunday, so Friday moves to Monday. A holiday on the next weekday is skipped, however long the run of holidays is. A date that is not usable, or a day outside the range of `Date`, returns `undefined`. Invalid `workingDays`, `businessHours`, `holidays`, or `timeZone` throws, and the calendar is checked before the dates. A `holidays` entry that is not a date or `{ date, name? }` throws `TypeError`, and one that is not a real date throws `RangeError`, with its position in the message, such as `holidays[0]`. An empty `workingDays` throws `RangeError`.

## Related

- [`getPreviousBusinessDay`](../get-previous-business-day/get-previous-business-day.md)
- [`isBusinessDay`](../is-business-day/is-business-day.md)
- [`getNextBusinessHoursStart`](../get-next-business-hours-start/get-next-business-hours-start.md)
