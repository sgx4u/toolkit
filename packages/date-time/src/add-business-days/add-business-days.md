# `addBusinessDays`

Moves a date by a number of business days, keeping the time of day.

## Import

```ts
import { addBusinessDays } from "@sgx4u/date-time";
```

## Signature

```ts
function addBusinessDays(
    addBusinessDaysArguments: AddBusinessDaysArgumentsType,
): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The starting instant.

### `amount`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Business days to add.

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
addBusinessDays({
    date: "2026-11-27T15:00:00Z",
    amount: 1,
    timeZone: "UTC",
})?.toISOString();
// "2026-11-30T15:00:00.000Z"

addBusinessDays({
    date: "2026-11-28T15:00:00Z",
    amount: 1,
    timeZone: "UTC",
})?.toISOString();
// "2026-11-30T15:00:00.000Z"
```

## Edge cases

Zero returns the same instant. A negative amount moves backward. A start on a weekend or holiday does not count; the first step lands on the next business day in that direction. Only the calendar day moves: the time of day of the start is applied once, on the final day, so a clock gap on a day in between does not shift it. 02:30 stays 02:30 after a New York spring-forward weekend. When the final day skips that time, the result moves forward by the length of the gap, and when it repeats that time, the result is the earlier one. `addDuration` does the same. The count does not walk day by day, so a huge amount and any run of closed days cost the same. A bad `date`, a non-integer `amount`, or a result outside the range of `Date` returns `undefined`. Invalid `workingDays`, `businessHours`, `holidays`, or `timeZone` throws, and the calendar is checked before the dates. A `holidays` entry that is not a date or `{ date, name? }` throws `TypeError`, and one that is not a real date throws `RangeError`, with its position in the message, such as `holidays[0]`. An empty `workingDays` throws `RangeError`.

## Related

- [`addBusinessHours`](../add-business-hours/add-business-hours.md) adds working time inside open hours.
- [`getNextBusinessDay`](../get-next-business-day/get-next-business-day.md) finds the next open day.
