# `isHoliday`

Reports whether a date is one of the given holidays.

## Import

```ts
import { isHoliday } from "@sgx4u/date-time";
```

## Signature

```ts
function isHoliday(
    isHolidayArguments: IsHolidayArgumentsType & { includeName: true },
): HolidayCheckType;
function isHoliday(
    isHolidayArguments: IsHolidayArgumentsType & { includeName?: false },
): boolean;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to test.

### `holidays`

- **Type:** `readonly (ConfiguredHolidayType | DateInputType)[]`
- **Required:** no
- **Default:** `[]`
- **Meaning:** Holidays to match. A bare date has no name. Omit it for none.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone.
- **Meaning:** Zone used to read the calendar day.

### `includeName`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, the result is `{ isHoliday, name? }` instead of a boolean.

## Examples

```ts
isHoliday({
    date: "2026-01-26",
    holidays: [{ date: "2026-01-26", name: "Republic Day" }],
    timeZone: "Asia/Kolkata",
});
// true

isHoliday({
    date: "2026-01-26",
    holidays: [{ date: "2026-01-26", name: "Republic Day" }],
    timeZone: "Asia/Kolkata",
    includeName: true,
});
// { isHoliday: true, name: "Republic Day" }
```

## Edge cases

A date that is not real returns `false`, or `{ isHoliday: false }` when `includeName` is true. The first matching entry wins. An entry with no name omits `name`. Every entry is checked, matching or not: an entry that is not a date or `{ date, name? }` throws `TypeError`, and one that is not a real date throws `RangeError`, with its position, such as `holidays[0]`. An unusable `timeZone` throws `RangeError`. `holidays` must be an array.

## Related

- [`isBusinessDay`](../is-business-day/is-business-day.md)
- [`indiaHolidays`](../holidays/india-holidays/india-holidays.md)
