# `getPreviousWeekday`

Returns the start of the previous day that falls on `weekday`.

## Import

```ts
import { getPreviousWeekday } from "@sgx4u/date-time";
```

## Signature

```ts
function getPreviousWeekday(
    getPreviousWeekdayArguments: GetNextWeekdayArgumentsType,
): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to step from.

### `weekday`

- **Type:** `WeekdayType`
- **Required:** yes
- **Default:**
- **Meaning:** ISO weekday, Monday `1` through Sunday `7`.

### `includeCurrentDay`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, a date that is already that weekday returns the start of that day.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
import { getPreviousWeekday } from "@sgx4u/date-time";

getPreviousWeekday({
    date: "2026-11-26T15:00:00Z",
    weekday: 1,
    timeZone: "UTC",
}).toISOString();
// "2026-11-23T00:00:00.000Z"

getPreviousWeekday({
    date: "2026-11-26T15:00:00Z",
    weekday: 4,
    timeZone: "UTC",
}).toISOString();
// "2026-11-19T00:00:00.000Z"

getPreviousWeekday({
    date: "2026-11-26T15:00:00Z",
    weekday: 4,
    timeZone: "UTC",
    includeCurrentDay: true,
}).toISOString();
// "2026-11-26T00:00:00.000Z"
```

## Edge cases

`weekday` is an ISO number, Monday `1` through Sunday `7`. The current day is skipped unless `includeCurrentDay` is `true`. The result is the start of that day in `timeZone`. A date that is not a real date returns `undefined`. An out-of-range weekday throws a `RangeError`.

## Related

- [`getNextWeekday`](../get-next-weekday/get-next-weekday.md)
- [`getNthWeekdayOfMonth`](../get-nth-weekday-of-month/get-nth-weekday-of-month.md)
- [`getPreviousBusinessDay`](../get-previous-business-day/get-previous-business-day.md)
