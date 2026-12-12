# `formatTimeZoneName`

Returns the localized name of a time zone at an instant.

## Import

```ts
import { formatTimeZoneName } from "@sgx4u/date-time";
```

## Signature

```ts
function formatTimeZoneName(
    formatTimeZoneNameArguments: FormatTimeZoneNameArgumentsType,
): string | undefined;
```

## Parameters

### `timeZone`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** An IANA name or a fixed offset.

### `style`

- **Type:** `"long" | "short" | "shortOffset" | "longOffset" | "shortGeneric" | "longGeneric"`
- **Required:** no
- **Default:** `"long"`
- **Meaning:** The `Intl` time zone name style.

### `at`

- **Type:** `DateInputType`
- **Required:** no
- **Default:** The current time.
- **Meaning:** The instant at which the name is read. Names can change with daylight saving.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime's default locale.
- **Meaning:** A BCP 47 language tag, or a list of tags in preference order.

## Examples

```ts
formatTimeZoneName({
    timeZone: "Asia/Kolkata",
    locale: "en-US",
    at: "2026-01-01T00:00:00Z",
});
// "India Standard Time"

formatTimeZoneName({
    timeZone: "Asia/Kolkata",
    locale: "en-US",
    style: "longOffset",
    at: "2026-01-01T00:00:00Z",
});
// "GMT+05:30"

formatTimeZoneName({
    timeZone: "America/New_York",
    locale: "en-US",
    at: "2026-01-15T17:00:00Z",
});
// "Eastern Standard Time"
```

## Edge cases

Names can change with daylight saving, so `at` selects which name is read. An unknown zone, style, or locale throws `RangeError`. A value of `at` that is not a real date returns `undefined`.

## Related

- [`formatUtcOffset`](../format-utc-offset/format-utc-offset.md) writes the offset in minutes as text.
- [`getUtcOffset`](../get-utc-offset/get-utc-offset.md) returns the offset in minutes.
- [`listTimeZones`](../list-time-zones/list-time-zones.md) lists IANA time zone names.
