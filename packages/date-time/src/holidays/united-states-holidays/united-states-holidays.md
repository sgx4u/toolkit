# `unitedStatesHolidays`

United States federal holidays for one year, as `{ date, name }`.

## Import

```ts
import { unitedStatesHolidays } from "@sgx4u/date-time/holidays/united-states";
```

## Signature

```ts
function unitedStatesHolidays(
    year: number,
): ConfiguredHolidayType[] | undefined;
```

## Parameters

### `year`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** The Gregorian year.

## Examples

```ts
import { unitedStatesHolidays } from "@sgx4u/date-time/holidays/united-states";

unitedStatesHolidays(2026);
```

## Edge cases

`date` is the observed day as `YYYY-MM-DD`. A Saturday holiday is the Friday before, and a Sunday holiday is the Monday after. Juneteenth starts in 2021 and Martin Luther King Jr. Day in 1986. Each holiday is listed with the year of its own date, so a New Year's Day observed on the previous 31 December is in the list of the following year; join neighbouring years for a business calendar. A year that is not an integer returns `undefined`.

## Related

- [`isHoliday`](../../is-holiday/is-holiday.md)
- [`indiaHolidays`](../india-holidays/india-holidays.md)
