# `unitedKingdomHolidays`

England and Wales bank holidays for one year, as `{ date, name }`.

## Import

```ts
import { unitedKingdomHolidays } from "@sgx4u/date-time/holidays/united-kingdom";
```

## Signature

```ts
function unitedKingdomHolidays(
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
import { unitedKingdomHolidays } from "@sgx4u/date-time/holidays/united-kingdom";

unitedKingdomHolidays(2026);
```

## Edge cases

`date` is the observed day as `YYYY-MM-DD`. A weekend holiday moves to the next free weekday. The early May holiday starts in 1978. The one-off changes since then are included: the early May holiday moved to VE Day in 1995 and 2020, the Spring bank holiday moved in 2002, 2012, and 2022, and the extra holidays are the royal weddings of 1981 and 2011, the Millennium (1999), the Golden Jubilee (2002), the Diamond Jubilee (2012), the Platinum Jubilee and the State Funeral of Queen Elizabeth II (2022), and the Coronation (2023). When Christmas Day is a Sunday, Boxing Day keeps Monday and Christmas Day is observed on Tuesday. Each holiday is listed with the year of its own date, so a New Year's Day observed on the previous 31 December is in the list of the following year; join neighbouring years for a business calendar. A year that is not an integer returns `undefined`.

## Related

- [`isHoliday`](../../is-holiday/is-holiday.md)
- [`unitedStatesHolidays`](../united-states-holidays/united-states-holidays.md)
