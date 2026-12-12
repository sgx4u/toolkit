# `getTimeZoneDifference`

Returns how many minutes the first zone is ahead of the second.

## Import

```ts
import { getTimeZoneDifference } from "@sgx4u/date-time";
```

## Signature

```ts
function getTimeZoneDifference(
    getTimeZoneDifferenceArguments: GetTimeZoneDifferenceArgumentsType,
): number | undefined;
```

## Parameters

### `firstTimeZone`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The zone being compared.

### `secondTimeZone`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The zone it is compared with.

### `at`

- **Type:** `DateInputType`
- **Required:** no
- **Default:** The current time.
- **Meaning:** The instant at which the offsets are read.

## Examples

```ts
import { getTimeZoneDifference } from "@sgx4u/date-time";

getTimeZoneDifference({
    firstTimeZone: "Asia/Kolkata",
    secondTimeZone: "UTC",
    at: "2026-01-01T00:00:00Z",
});
// 330

getTimeZoneDifference({
    firstTimeZone: "UTC",
    secondTimeZone: "Asia/Kolkata",
    at: "2026-01-01T00:00:00Z",
});
// -330

getTimeZoneDifference({
    firstTimeZone: "America/New_York",
    secondTimeZone: "UTC",
    at: "2024-01-15T12:00:00Z",
});
// -300

getTimeZoneDifference({
    firstTimeZone: "America/New_York",
    secondTimeZone: "UTC",
    at: "2024-07-15T12:00:00Z",
});
// -240
```

## Edge cases

A negative result means the first zone is behind the second. The difference follows daylight saving, so it can change between winter and summer. An unknown zone throws a `RangeError`.

## Related

- [`getUtcOffset`](../get-utc-offset/get-utc-offset.md)
- [`isDaylightSavingTime`](../is-daylight-saving-time/is-daylight-saving-time.md)
- [`getNextTimeZoneTransition`](../get-next-time-zone-transition/get-next-time-zone-transition.md)
