# `getWallTimeStatus`

Reports whether a wall time exists once, never, or twice.

## Import

```ts
import { getWallTimeStatus } from "@sgx4u/date-time";
```

## Signature

```ts
function getWallTimeStatus(
    getWallTimeStatusArguments: GetWallTimeStatusArgumentsType,
): WallTimeStatusType;
```

## Parameters

### `parts`

- **Type:** `DatePartsInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The wall-clock fields. Omitted fields default to their minimum.

### `timeZone`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** An IANA name or a fixed offset.

## Examples

```ts
import { getWallTimeStatus } from "@sgx4u/date-time";

getWallTimeStatus({
    parts: { year: 2024, month: 3, day: 10, hour: 2, minute: 30 },
    timeZone: "America/New_York",
});
// "skipped"

getWallTimeStatus({
    parts: { year: 2024, month: 11, day: 3, hour: 1, minute: 30 },
    timeZone: "America/New_York",
});
// "repeated"

getWallTimeStatus({
    parts: { year: 2024, month: 6, day: 15, hour: 12 },
    timeZone: "America/New_York",
});
// "valid"
```

## Edge cases

`"skipped"` is a spring-forward gap, `"repeated"` is a fall-back overlap, and `"valid"` exists once. Omitted clock fields default to 0, and an omitted month or day defaults to 1. Parts that are not a real calendar day and time, or that fall outside the range of `Date`, return `undefined`. `parts` that is not an object throws a `TypeError`. An unknown zone throws a `RangeError`.

## Related

- [`getDateParts`](../get-date-parts/get-date-parts.md)
- [`getNextTimeZoneTransition`](../get-next-time-zone-transition/get-next-time-zone-transition.md)
- [`isDaylightSavingTime`](../is-daylight-saving-time/is-daylight-saving-time.md)
