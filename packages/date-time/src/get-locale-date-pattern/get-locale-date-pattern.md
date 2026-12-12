# `getLocaleDatePattern`

Returns the locale's numeric date pattern, such as `dd/MM/yyyy`.

## Import

```ts
import { getLocaleDatePattern } from "@sgx4u/date-time";
```

## Signature

```ts
function getLocaleDatePattern(
    getLocaleDatePatternArguments: GetLocaleDatePatternArgumentsType,
): string;
```

## Parameters

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime's default locale.
- **Meaning:** A BCP 47 language tag, or a list of tags in preference order.

## Examples

```ts
import { getLocaleDatePattern } from "@sgx4u/date-time";

getLocaleDatePattern({ locale: "en-US" });
// "MM/dd/yyyy"

getLocaleDatePattern({ locale: "en-GB" });
// "dd/MM/yyyy"

getLocaleDatePattern({ locale: "th-TH" });
// "dd/MM/yyyy"
```

## Edge cases

The pattern is the one `Intl` writes in the Gregorian calendar, so `th-TH` is `dd/MM/yyyy` and not the Buddhist year. Separators and suffixes such as the Bulgarian `г.` are copied. The day and month are always two digits in the pattern. An invalid `locale` throws.

## Related

- [`matchesDatePattern`](../matches-date-pattern/matches-date-pattern.md)
- [`getLocaleHourCycle`](../get-locale-hour-cycle/get-locale-hour-cycle.md)
- [`getMonthNames`](../get-month-names/get-month-names.md)
