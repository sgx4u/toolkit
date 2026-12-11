# `getObservedDate`

Returns the substitute day when a holiday falls on a weekend.

## Import

```ts
import { getObservedDate } from "@sgx4u/date-time";
```

## Signature

```ts
function getObservedDate(
    getObservedDateArguments: GetObservedDateArgumentsType,
): CalendarDateType;
```

## Parameters

### `date`

- **Type:** `CalendarDateType`
- **Required:** yes
- **Default:**
- **Meaning:** The holiday's calendar date.

### `policy`

- **Type:** `ObservancePolicyType`
- **Required:** yes
- **Default:**
- **Meaning:** How a weekend holiday moves.

### `workingDays`

- **Type:** `readonly WeekdayType[]`
- **Required:** no
- **Default:** `[1, 2, 3, 4, 5]`
- **Meaning:** ISO weekdays that are open. Non-working days count as the weekend.

## Examples

```ts
import { getObservedDate } from "@sgx4u/date-time";

getObservedDate({
    date: { year: 2020, month: 7, day: 4 },
    policy: "nearest-weekday",
});
// { year: 2020, month: 7, day: 3 }

getObservedDate({
    date: { year: 2020, month: 7, day: 4 },
    policy: "next-monday",
});
// { year: 2020, month: 7, day: 6 }

getObservedDate({ date: { year: 2020, month: 7, day: 4 }, policy: "none" });
// { year: 2020, month: 7, day: 4 }

getObservedDate({
    date: { year: 2020, month: 7, day: 4 },
    policy: "next-weekday",
});
// { year: 2020, month: 7, day: 6 }
```

## Edge cases

4 July 2020 was a Saturday. `"nearest-weekday"` moves to the nearest open day. With the default weekend that is Friday for a Saturday and Monday for a Sunday. When both neighbors are the same distance, Saturday still moves back and Sunday still moves forward. `"next-weekday"` and `"next-monday"` move a weekend holiday forward to Monday. `"none"` returns the date unchanged. An unknown policy throws a `RangeError`. `"next-weekday"` also throws a `RangeError` when `workingDays` leaves every weekday closed.

## Related

- [`getHoliday`](../get-holiday/get-holiday.md)
- [`getHolidaysInYear`](../get-holidays-in-year/get-holidays-in-year.md)
- [`getEasterSunday`](../get-easter-sunday/get-easter-sunday.md)
