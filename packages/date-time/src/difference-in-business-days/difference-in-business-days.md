# `differenceInBusinessDays`

Counts business days in `[earlier, later)` by calendar day.

## Import

```ts
import { differenceInBusinessDays } from "@sgx4u/date-time";
```

## Signature

```ts
function differenceInBusinessDays(
    differenceInBusinessDaysArguments: DifferenceInBusinessDaysArgumentsType,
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
differenceInBusinessDays({
    later: "2026-11-30T00:00:00Z",
    earlier: "2026-11-27T00:00:00Z",
    timeZone: "UTC",
});
// 1

differenceInBusinessDays({
    later: "2026-11-27T00:00:00Z",
    earlier: "2026-11-30T00:00:00Z",
    timeZone: "UTC",
});
// -1

differenceInBusinessDays({
    later: "2024-03-01T00:00:00Z",
    earlier: "2024-02-28T00:00:00Z",
    timeZone: "UTC",
});
// 2
```

Friday 27 November 2026 is inside the first range and Monday 30 November is excluded, so the weekend drops out and the count is 1. Wednesday 28 February and Thursday 29 February 2024 are both inside the third range, and Friday 1 March is excluded.

## Edge cases

The calendar day of `later` is excluded. The result is negative when `later` is before `earlier`. A holiday in the range is skipped. Days are counted with whole weeks, so any range costs the same. A date that is not usable returns `undefined`. Invalid `workingDays`, `businessHours`, `holidays`, or `timeZone` throws, and the calendar is checked before the dates. A `holidays` entry that is not a date or `{ date, name? }` throws `TypeError`, and one that is not a real date throws `RangeError`, with its position in the message, such as `holidays[0]`. An empty `workingDays` throws `RangeError`.

## Related

- [`addBusinessDays`](../add-business-days/add-business-days.md) moves a date by business days.
- [`differenceInBusinessHours`](../difference-in-business-hours/difference-in-business-hours.md) measures open hours between two instants.
- [`isBusinessDay`](../is-business-day/is-business-day.md) reports whether one calendar day is open.
