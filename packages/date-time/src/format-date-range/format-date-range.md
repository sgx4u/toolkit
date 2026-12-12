# `formatDateRange`

Formats two dates as a range, collapsing shared parts.

## Import

```ts
import { formatDateRange } from "@sgx4u/date-time";
```

## Signature

```ts
function formatDateRange(
    formatDateRangeArguments: FormatDateRangeArgumentsType,
): string | undefined;
```

## Parameters

### `start`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The first instant.

### `end`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The second instant. It must not be before `start`.

### `dateStyle`

- **Type:** `"long" | "short" | "medium" | "full"`
- **Required:** no
- **Default:** `"medium"`
- **Meaning:** The date length. Used alone when `timeStyle` is omitted.

### `timeStyle`

- **Type:** `"long" | "short" | "medium" | "full"`
- **Required:** no
- **Default:**
- **Meaning:** The time length. Omit it to format the date only.

### `calendar`

- **Type:** `string`
- **Required:** no
- **Default:**
- **Meaning:** An `Intl` calendar name, such as `"gregory"`.

### `numberingSystem`

- **Type:** `string`
- **Required:** no
- **Default:**
- **Meaning:** An `Intl` numbering system.

### `hourCycle`

- **Type:** `"h11" | "h12" | "h23" | "h24"`
- **Required:** no
- **Default:**
- **Meaning:** The hour cycle passed to `Intl`.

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

## Examples

```ts
formatDateRange({
    start: "2026-01-03T00:00:00Z",
    end: "2026-01-05T00:00:00Z",
    timeZone: "UTC",
    locale: "en-US",
});
// "Jan 3\u2009\u2013\u20095, 2026"

formatDateRange({
    start: "2024-02-29T00:00:00Z",
    end: "2024-03-01T00:00:00Z",
    timeZone: "UTC",
    locale: "en-US",
});
// "Feb 29\u2009\u2013\u2009Mar 1, 2024"

formatDateRange({
    start: "2024-12-31T00:00:00Z",
    end: "2025-01-01T00:00:00Z",
    timeZone: "UTC",
    locale: "en-US",
});
// "Dec 31, 2024\u2009\u2013\u2009Jan 1, 2025"
```

## Edge cases

`start` after `end` returns `undefined`, as does a date that is not usable. An unknown style, calendar, numbering system, hour cycle, or locale throws `RangeError`, and it is reported before the dates are read. The calendar is Gregorian unless `calendar` names another. The separator in `en-US` is a narrow no-break space, an en dash, and a narrow no-break space. A range that stays in one month drops the repeated month. A range that crosses a year keeps both years. In `America/New_York`, `2024-03-10T05:00:00Z` through `2024-03-11T04:00:00Z` is `Mar 10\u2009\u2013\u200911, 2024`.

## Related

- [`formatDateWithStyle`](../format-date-with-style/format-date-with-style.md) formats one instant with the same styles.
- [`formatDate`](../format-date/format-date.md) formats one instant with a token pattern.
