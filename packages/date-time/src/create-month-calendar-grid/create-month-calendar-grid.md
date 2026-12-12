# `createMonthCalendarGrid`

Builds the weeks that cover one month, for a calendar UI.

## Import

```ts
import { createMonthCalendarGrid } from "@sgx4u/date-time";
```

## Signature

```ts
function createMonthCalendarGrid(
    createMonthCalendarGridArguments: CreateMonthCalendarGridArgumentsType,
): MonthCalendarGridType | undefined;
```

## Parameters

### `year`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** The Gregorian year.

### `month`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** The month, from 1 through 12.

### `fixedWeekCount`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Whether the grid always has six weeks.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

### `weekStartsOn`

- **Type:** `WeekdayType`
- **Required:** no
- **Default:** `1`
- **Meaning:** ISO weekday number that starts the week. `1` is Monday.

## Examples

```ts
createMonthCalendarGrid({
    year: 2021,
    month: 2,
    timeZone: "UTC",
    weekStartsOn: 1,
})?.weeks.length;
// 4
```

## Edge cases

A non-integer `year` or `month` outside 1 through 12 returns `undefined`. An invalid `weekStartsOn` or unusable `timeZone` throws `RangeError`. Each day is the start of that calendar day in the zone. Neighboring-month cells have `isInMonth: false`.

## Related

- [`getDateParts`](../get-date-parts/get-date-parts.md) reads fields from a grid day.
- [`getIsoWeek`](../get-iso-week/get-iso-week.md) reads the ISO week of a day.
