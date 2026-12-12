# `createDateTime`

Builds a date-time toolkit with defaults bound in.

## Import

```ts
import { createDateTime } from "@sgx4u/date-time";
```

## Signature

```ts
function createDateTime<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): DateTimeInstanceType<Config>;
```

## Parameters

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** IANA time zone, `"UTC"`, or a fixed offset (`+05:30`, `+0530`, `+05`).

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime's default locale.
- **Meaning:** BCP 47 language tag, or tags in preference order.

### `weekStartsOn`

- **Type:** `WeekdayType`
- **Required:** no
- **Default:** `1`
- **Meaning:** ISO weekday that starts a week. `1` is Monday and `7` is Sunday.

### `minimumDaysInFirstWeek`

- **Type:** `number`
- **Required:** no
- **Default:** `1`
- **Meaning:** How many days of the year the first week must contain.

### `workingDays`

- **Type:** `readonly WeekdayType[]`
- **Required:** no
- **Default:** `[1, 2, 3, 4, 5]` (Monday through Friday).
- **Meaning:** ISO weekdays that count as business days. Every other weekday is a weekend.

### `businessHours`

- **Type:** `readonly TimeRangeType[]`
- **Required:** no
- **Default:** `[{ start: "09:00", end: "17:00" }]`
- **Meaning:** Working windows on a business day. An empty list means the whole day.

### `disambiguation`

- **Type:** `DisambiguationType`
- **Required:** no
- **Default:** `"compatible"`
- **Meaning:** How a skipped or repeated wall time becomes an instant.

### `now`

- **Type:** `() => Date`
- **Required:** no
- **Default:** `() => new Date()`
- **Meaning:** Clock used when a call does not pass `now`.

### `holidays`

- **Type:** `readonly ConfiguredHolidayType[]`
- **Required:** no
- **Default:** `[]`
- **Meaning:** Holidays closed by business-day functions and `isHoliday`.

### `numeric`

- **Type:** `"always" | "auto"`
- **Required:** no
- **Default:** `"auto"`
- **Meaning:** `numeric` passed to relative-time formatting when a call omits it.

### `overflow`

- **Type:** `OverflowType`
- **Required:** no
- **Default:** `"constrain"`
- **Meaning:** What to do when a calendar day does not exist in the target month.

### `formatPattern`

- **Type:** `string`
- **Required:** no
- **Default:** No pattern. A call must pass `pattern`.
- **Meaning:** Pattern used by `formatDate` when a call omits `pattern`.

### `fiscalYearStartMonth`

- **Type:** `number`
- **Required:** no
- **Default:** None. Fiscal calls must pass it unless the config does.
- **Meaning:** Month the fiscal year starts, from `1` through `12`.

### `fiscalYearLabel`

- **Type:** `"start-year" | "end-year"`
- **Required:** no
- **Default:** `"end-year"`
- **Meaning:** Which calendar year labels a fiscal year.

### `relativeTimeStyle`

- **Type:** `"long" | "short" | "narrow"`
- **Required:** no
- **Default:** `"long"`
- **Meaning:** Width of relative-time text when a call omits `style`.

## Examples

```ts
const dateTime = createDateTime({
    weekStartsOn: 7,
    timeZone: "Asia/Kolkata",
});
dateTime.formatIsoDate({ date: "2026-01-02T00:00:00Z" });
// "2026-01-02"
```

## Edge cases

Omitting `config` keeps the built-in defaults. A field with the wrong type throws a `TypeError`. A time zone, locale, weekday, or other setting this runtime cannot use throws a `RangeError`.

## Related

- [`createRecurrence`](../create-recurrence/create-recurrence.md) binds the same config for recurrence.
- [`createCron`](../create-cron/create-cron.md) binds the same config for cron.
- [`createNaturalLanguage`](../create-natural-language/create-natural-language.md) binds the same config for English phrases.
- [`createAstronomy`](../create-astronomy/create-astronomy.md) binds the same config for sunrise and moon phase.
