# `roundToUnit`

Rounds a date to a unit increment.

## Import

```ts
import { roundToUnit } from "@sgx4u/date-time";
```

## Signature

```ts
function roundToUnit(
    roundToUnitArguments: RoundToUnitArgumentsType,
): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant to round.

### `unit`

- **Type:** `TimeUnitType | "decade"`
- **Required:** yes
- **Default:**
- **Meaning:** The unit to round to.

### `increment`

- **Type:** `number`
- **Required:** no
- **Default:** `1`
- **Meaning:** How many units form one step. For minutes, `15` rounds to the quarter hour.

### `mode`

- **Type:** `"nearest" | "down" | "up"`
- **Required:** no
- **Default:** `"nearest"`
- **Meaning:** Which boundary to choose. `"nearest"` at the halfway point moves later.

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
roundToUnit({
    date: "2024-06-15T10:07:30Z",
    unit: "minute",
    timeZone: "UTC",
    increment: 15,
}).toISOString();
// "2024-06-15T10:15:00.000Z"

roundToUnit({
    date: "2024-06-15T10:07:00Z",
    unit: "minute",
    timeZone: "UTC",
    increment: 15,
    mode: "down",
}).toISOString();
// "2024-06-15T10:00:00.000Z"

roundToUnit({
    date: "2024-06-15T10:07:00Z",
    unit: "minute",
    timeZone: "UTC",
    increment: 15,
    mode: "up",
}).toISOString();
// "2024-06-15T10:15:00.000Z"
```

## Edge cases

For minutes the increment must be one of 1, 2, 3, 4, 5, 6, 10, 12, 15, 20, or 30. An increment that does not divide the next clock unit throws `RangeError`, so `7` minutes throws. `"nearest"` at the exact halfway point moves away from the earlier boundary. An unknown `mode` throws `RangeError`. A date that is not a real date returns `undefined`.

Units are measured on the wall clock in `timeZone`. A daylight-saving gap that removes the rounded boundary moves forward to the first instant that exists. `2024-03-10T06:40:00Z` is 1:40 in `America/New_York`. Rounding that instant to the hour returns `2024-03-10T07:00:00.000Z`, because 2:00 does not exist. A clock change earlier in the day does not shift the result, and an instant in a repeated hour keeps its own occurrence: `2024-11-03T06:20:00Z` rounded down to the hour in `America/New_York` is `2024-11-03T06:00:00.000Z`.

## Related

- [`startOfUnit`](../start-of-unit/start-of-unit.md) returns the first millisecond of a unit.
- [`roundDuration`](../round-duration/round-duration.md) rounds a duration to a unit.
- [`endOfUnit`](../end-of-unit/end-of-unit.md) returns the last millisecond of a unit.
