# `getMonthNames`

Returns the 12 month names, January first.

## Import

```ts
import { getMonthNames } from "@sgx4u/date-time";
```

## Signature

```ts
function getMonthNames(
    getMonthNamesArguments: GetMonthNamesArgumentsType = {},
): string[];
```

## Parameters

### `width`

- **Type:** `"long" | "short" | "narrow"`
- **Required:** no
- **Default:** `"long"`
- **Meaning:** The name length.

### `context`

- **Type:** `"format" | "standalone"`
- **Required:** no
- **Default:** `"standalone"`
- **Meaning:** `"format"` is the name used inside a date. `"standalone"` is the name alone.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime's default locale.
- **Meaning:** A BCP 47 language tag, or a list of tags in preference order.

## Examples

```ts
import { getMonthNames } from "@sgx4u/date-time";

getMonthNames({ locale: "en-US" })[0];
// "January"

getMonthNames({ locale: "en-US", width: "short" })[0];
// "Jan"

getMonthNames({ locale: "de" })[0];
// "Januar"

getMonthNames({ locale: "en-US" }).length;
// 12
```

## Edge cases

The names come from the runtime for a fixed UTC reference year, so the result does not depend on the system zone. The names are Gregorian whatever the locale's usual calendar, so `fa-IR` and `th-TH` give January through December. An unknown `width`, `context`, or `locale` throws a `RangeError`. `standalone` is the name used alone, and `format` is the name used inside a date. A locale that writes only a number inside a date, such as `ja` and `zh`, gives the standalone name for `format`. The array always has 12 names when the call succeeds.

## Related

- [`getWeekdayNames`](../get-weekday-names/get-weekday-names.md)
- [`getLocaleDatePattern`](../get-locale-date-pattern/get-locale-date-pattern.md)
- [`getQuarter`](../get-quarter/get-quarter.md)
