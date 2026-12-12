# `getHoliday`

Returns the holiday that falls on a date, if any.

## Import

```ts
import { getHoliday } from "@sgx4u/date-time";
```

## Signature

```ts
function getHoliday(
    getHolidayArguments: GetHolidayArgumentsType,
): HolidayType | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to test.

### `rules`

- **Type:** `readonly HolidayRuleType[]`
- **Required:** yes
- **Default:**
- **Meaning:** The holiday rules.

### `matchObservedDate`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Match the observed substitute day. When false, only the original date matches.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
import { getHoliday } from "@sgx4u/date-time";

getHoliday({
    date: "2020-07-03T00:00:00Z",
    rules: [
        {
            name: "Independence Day",
            date: { kind: "fixed", month: 7, day: 4 },
            observed: "nearest-weekday",
        },
    ],
    timeZone: "UTC",
})?.name;
// "Independence Day"

getHoliday({
    date: "2020-07-03T00:00:00Z",
    rules: [
        {
            name: "Independence Day",
            date: { kind: "fixed", month: 7, day: 4 },
            observed: "nearest-weekday",
        },
    ],
    timeZone: "UTC",
    matchObservedDate: false,
})?.name;
// undefined

getHoliday({
    date: "2026-04-03T00:00:00Z",
    rules: [{ name: "Good Friday", date: { kind: "easter-offset", days: -2 } }],
    timeZone: "UTC",
})?.name;
// "Good Friday"
```

## Edge cases

Not a holiday returns `undefined`, and so does a `date` that is not real. An observed day can fall in the year before or after the holiday's own year, and it matches: 2021-12-31 is New Year's Day 2022 observed when 1 January falls on a Saturday. A non-array `rules` throws `TypeError`. A rule or a date rule with the wrong shape, or out of range, such as 30 February, throws with its path, such as `rules[0].date.day`. An invalid `timeZone` throws `RangeError`.

## Related

- [`isHoliday`](../is-holiday/is-holiday.md)
- [`getHolidaysInYear`](../get-holidays-in-year/get-holidays-in-year.md)
- [`getObservedDate`](../get-observed-date/get-observed-date.md)
