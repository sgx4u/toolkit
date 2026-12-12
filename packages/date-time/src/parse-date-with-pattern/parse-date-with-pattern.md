# `parseDateWithPattern`

Parses text written with the same tokens as `formatDate`.

## Import

```ts
import { parseDateWithPattern } from "@sgx4u/date-time";
```

## Signature

```ts
function parseDateWithPattern(
    parseDateWithPatternArguments: ParseDateWithPatternArgumentsType,
): Date | undefined;
```

## Parameters

### `value`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The text to parse.

### `pattern`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The CLDR-style pattern.

### `referenceDate`

- **Type:** `DateInputType`
- **Required:** no
- **Default:** The current time.
- **Meaning:** Fields missing from the pattern come from this instant. Omitted time

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime's default locale.
- **Meaning:** A BCP 47 language tag, or a list of tags in preference order.

### `disambiguation`

- **Type:** `DisambiguationType`
- **Required:** no
- **Default:** `"compatible"`
- **Meaning:** Which instant to use at a daylight-saving gap or overlap.

## Examples

```ts
parseDateWithPattern({
    value: "2026-11-26 03:30",
    pattern: "yyyy-MM-dd HH:mm",
    timeZone: "Asia/Kolkata",
})?.toISOString();
// "2026-11-25T22:00:00.000Z"

parseDateWithPattern({
    value: "November 26, 2026",
    pattern: "MMMM d, yyyy",
    timeZone: "UTC",
    locale: "en-US",
})?.toISOString();
// "2026-11-26T00:00:00.000Z"

parseDateWithPattern({
    value: "3:30 PM",
    pattern: "h:mm a",
    timeZone: "UTC",
    locale: "en-US",
    referenceDate: "2026-11-26T00:00:00Z",
})?.toISOString();
// "2026-11-26T15:30:00.000Z"

parseDateWithPattern({
    value: "2026-02-30",
    pattern: "yyyy-MM-dd",
    timeZone: "UTC",
});
// undefined
```

## Edge cases

Text that does not match the pattern returns `undefined`. A day that does not exist returns `undefined`. Numeric tokens match exactly. Month names, weekday names, eras, and AM/PM come from `Intl` for `locale`. Fields missing from the pattern come from `referenceDate`. When the pattern contains a date field, omitted time fields become zero. A value or pattern that is not a string throws `TypeError`. A bad `locale`, `timeZone`, or `disambiguation`, an unknown token, and a token that `formatDate` writes but this cannot read (`yy`, `Q`, `Y`, `w`, `D`, `e`, `X`, `x`, `O`, `z`, `VV`) throw `RangeError` (`yy` is write-only because two digits do not say the century), and they are reported before `value` and `referenceDate` are read. An unpadded token reads one or two digits and gives digits back to the next token, so `Hmm` reads `930` as 9:30. `K` is hour 0 through 11 and `h` is 1 through 12. A narrow name that fits more than one value, such as the month `J`, returns `undefined`. With an era, `y` is the year of the era. Names use the Gregorian calendar. A result outside the `Date` range returns `undefined`.

`"compatible"` moves a skipped wall time forward by the gap and keeps the earlier instant of a repeated time. `2024-03-10 02:30` in `America/New_York` returns `2024-03-10T07:30:00.000Z`. `"reject"` on that gap returns `undefined`.

## Related

- [`formatDate`](../format-date/format-date.md) writes text with the same tokens.
- [`matchesDatePattern`](../matches-date-pattern/matches-date-pattern.md) reports whether text fits a pattern.
- [`parseLocaleDate`](../parse-locale-date/parse-locale-date.md) parses a locale's numeric date.
