# `isBusinessDay`

Reports whether a date falls on a business day.

## Import

```ts
import { isBusinessDay } from "@sgx4u/date-time";
```

## Signature

```ts
function isBusinessDay(
    isBusinessDayArguments: IsBusinessDayArgumentsType,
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
import { isBusinessDay } from "@sgx4u/date-time";

isBusinessDay({ date: "2026-11-26T00:00:00Z", timeZone: "UTC" });
// true

isBusinessDay({ date: "2026-11-28T00:00:00Z", timeZone: "UTC" });
// false

isBusinessDay({
    date: "2026-11-26T00:00:00Z",
    timeZone: "UTC",
    holidays: ["2026-11-26"],
});
// false
```

## Edge cases

A business day is a day whose ISO weekday is in `workingDays` and that `holidays` does not match. The default working week is Monday through Friday. `businessHours` does not affect this check. A value that is not a real date returns `false`. Invalid `workingDays`, `businessHours`, `holidays`, or `timeZone` throws, and the calendar is checked before the dates. A `holidays` entry that is not a date or `{ date, name? }` throws `TypeError`, and one that is not a real date throws `RangeError`, with its position in the message, such as `holidays[0]`. An empty `workingDays` throws `RangeError`.

## Related

- [`isWithinBusinessHours`](../is-within-business-hours/is-within-business-hours.md)
- [`getNextBusinessDay`](../get-next-business-day/get-next-business-day.md)
- [`isWeekend`](../is-weekend/is-weekend.md)
