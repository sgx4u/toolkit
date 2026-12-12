# `getUtcOffset`

Returns the offset from UTC, in minutes, for an instant in a zone.

## Import

```ts
import { getUtcOffset } from "@sgx4u/date-time";
```

## Signature

```ts
function getUtcOffset(
    getUtcOffsetArguments: GetUtcOffsetArgumentsType,
): number | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant to measure.

### `timeZone`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** An IANA name or a fixed offset.

## Examples

```ts
import { getUtcOffset } from "@sgx4u/date-time";

getUtcOffset({ date: "2024-06-15T12:00:00Z", timeZone: "Asia/Kolkata" });
// 330

getUtcOffset({ date: "2024-01-15T12:00:00Z", timeZone: "America/New_York" });
// -300

getUtcOffset({ date: "2024-07-15T12:00:00Z", timeZone: "America/New_York" });
// -240

getUtcOffset({ date: "2024-06-15T12:00:00Z", timeZone: "UTC" });
// 0
```

## Edge cases

Positive means the zone is ahead of UTC. The value can include a fraction when a historical offset is not a whole minute. Daylight saving changes the offset for the same zone. An unknown zone throws a `RangeError`. A value that is not a real date returns `undefined`.

## Related

- [`getTimeZoneDifference`](../get-time-zone-difference/get-time-zone-difference.md)
- [`isDaylightSavingTime`](../is-daylight-saving-time/is-daylight-saving-time.md)
- [`getDateParts`](../get-date-parts/get-date-parts.md)
