# `matchesDatePattern`

Reports whether text fits a date pattern and is a real date.

## Import

```ts
import { matchesDatePattern } from "@sgx4u/date-time";
```

## Signature

```ts
function matchesDatePattern(
    matchesDatePatternArguments: MatchesDatePatternArgumentsType,
): boolean;
```

## Parameters

### `value`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The text to test.

### `pattern`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The CLDR-style pattern.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime's default locale.
- **Meaning:** A BCP 47 language tag, or a list of tags in preference order.

## Examples

```ts
import { matchesDatePattern } from "@sgx4u/date-time";

matchesDatePattern({ value: "2026-11-26", pattern: "yyyy-MM-dd" });
// true

matchesDatePattern({ value: "26/11/2026", pattern: "dd/MM/yyyy" });
// true

matchesDatePattern({ value: "2026-02-30", pattern: "yyyy-MM-dd" });
// false

matchesDatePattern({ value: "11/26/2026", pattern: "yyyy-MM-dd" });
// false
```

## Edge cases

The text must match the pattern and be a real calendar date. 30 February does not match. `value` and `pattern` must be strings. A token that `formatDate` writes but `parseDateWithPattern` cannot read (`yy`, `Q`, `Y`, `w`, `D`, `e`, `X`, `x`, `O`, `z`, `VV`), an unknown token, or a bad `locale` throws a `RangeError` naming `matchesDatePattern`. `locale` supplies names when the pattern uses them. A field the pattern omits comes from 1 January 2000, so the answer never depends on the clock and `MM-dd` accepts `02-29`.

## Related

- [`getLocaleDatePattern`](../get-locale-date-pattern/get-locale-date-pattern.md)
- [`isValidDate`](../is-valid-date/is-valid-date.md)
- [`getMonthNames`](../get-month-names/get-month-names.md)
