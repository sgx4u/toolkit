# `getTimeOfDay`

Returns the wall-clock time of a date in a zone.

## Import

```ts
import { getTimeOfDay } from "@sgx4u/date-time";
```

## Signature

```ts
function getTimeOfDay(
    getTimeOfDayArguments: GetTimeOfDayArgumentsType,
): TimeOfDayType | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant to read.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:**
- **Meaning:** Zone used to read wall-clock fields.

## Examples

```ts
import { getTimeOfDay } from "@sgx4u/date-time";

getTimeOfDay({ date: "2026-11-25T22:00:00.000Z", timeZone: "Asia/Kolkata" });
// { hour: 3, minute: 30, second: 0, millisecond: 0 }

getTimeOfDay({ date: "2026-11-25T22:00:00.000Z", timeZone: "UTC" });
// { hour: 22, minute: 0, second: 0, millisecond: 0 }

getTimeOfDay({ date: "2026-11-25", timeZone: "UTC" });
// { hour: 0, minute: 0, second: 0, millisecond: 0 }
```

## Edge cases

`hour` is 0 through 23. A date-only string is midnight in the zone. The date can fall on the next calendar day in a zone ahead of UTC; this function returns only the clock time. A value that is not a real date returns `undefined`.

## Related

- [`getDateParts`](../get-date-parts/get-date-parts.md)
- [`isTimeOfDayInRange`](../is-time-of-day-in-range/is-time-of-day-in-range.md)
- [`getUtcOffset`](../get-utc-offset/get-utc-offset.md)
