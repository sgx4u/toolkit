# `changeTimeZoneKeepingWallTime`

Keeps the clock reading and moves it into another time zone.

## Import

```ts
import { changeTimeZoneKeepingWallTime } from "@sgx4u/date-time";
```

## Signature

```ts
function changeTimeZoneKeepingWallTime(
    changeTimeZoneKeepingWallTimeArguments: ChangeTimeZoneKeepingWallTimeArgumentsType,
): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The original instant.

### `fromTimeZone`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The zone the clock reading is taken from.

### `toTimeZone`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The zone that should show the same clock reading.

### `disambiguation`

- **Type:** `DisambiguationType`
- **Required:** no
- **Default:** `"compatible"`
- **Meaning:** Which instant to use at a daylight-saving gap or overlap.

## Examples

```ts
changeTimeZoneKeepingWallTime({
    date: "2026-11-26T03:30:00+05:30",
    fromTimeZone: "Asia/Kolkata",
    toTimeZone: "UTC",
})?.toISOString();
// "2026-11-26T03:30:00.000Z"
```

## Edge cases

A bad `date` returns `undefined`. An unknown zone throws `RangeError`. An unknown `disambiguation` throws `RangeError`. `disambiguation: "reject"` throws when the same clock time is skipped or repeated in the destination zone.

## Related

- [`getUtcOffset`](../get-utc-offset/get-utc-offset.md) reads the offset at an instant.
- [`createDate`](../create-date/create-date.md) builds an instant from wall-clock fields.
