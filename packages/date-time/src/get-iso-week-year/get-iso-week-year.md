# `getIsoWeekYear`

Returns the year the ISO week belongs to.

## Import

```ts
import { getIsoWeekYear } from "@sgx4u/date-time";
```

## Signature

```ts
function getIsoWeekYear(
    getIsoWeekYearArguments: GetIsoWeekYearArgumentsType,
): number | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The date to read.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
import { getIsoWeekYear } from "@sgx4u/date-time";

getIsoWeekYear({ date: "2026-01-01T00:00:00Z", timeZone: "UTC" });
// 2026

getIsoWeekYear({ date: "2025-12-31T00:00:00Z", timeZone: "UTC" });
// 2026

getIsoWeekYear({ date: "2023-01-01T00:00:00Z", timeZone: "UTC" });
// 2022
```

## Edge cases

Invalid `date` returns `undefined`. Invalid `timeZone` throws.

## Related

- [`getIsoWeek`](../get-iso-week/get-iso-week.md)
- [`getIsoWeeksInYear`](../get-iso-weeks-in-year/get-iso-weeks-in-year.md)
- [`getWeekOfYear`](../get-week-of-year/get-week-of-year.md)
