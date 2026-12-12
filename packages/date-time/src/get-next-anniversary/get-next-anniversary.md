# `getNextAnniversary`

Returns the start of the next anniversary of a date.

## Import

```ts
import { getNextAnniversary } from "@sgx4u/date-time";
```

## Signature

```ts
function getNextAnniversary(
    getNextAnniversaryArguments: GetNextAnniversaryArgumentsType,
): Date | undefined;
```

## Parameters

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The original date.

### `includeToday`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Whether today's anniversary counts as the next one.

### `leapDayBirthdayInCommonYears`

- **Type:** `LeapDayBirthdayType`
- **Required:** no
- **Default:** `"march-1"`
- **Meaning:** Where a February 29 birthday is reached in a common year.

### `now`

- **Type:** `DateInputType`
- **Required:** no
- **Default:** `Date.now()`, read on each call.
- **Meaning:** The instant to use instead of the current time.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
import { getNextAnniversary } from "@sgx4u/date-time";

getNextAnniversary({
    date: "2000-02-29",
    now: "2021-03-01T12:00:00Z",
    timeZone: "UTC",
}).toISOString();
// "2021-03-01T00:00:00.000Z"

getNextAnniversary({
    date: "2000-02-29",
    now: "2021-03-01T12:00:00Z",
    timeZone: "UTC",
    includeToday: false,
}).toISOString();
// "2022-03-01T00:00:00.000Z"

getNextAnniversary({
    date: "2000-06-15",
    now: "2026-06-16T00:00:00Z",
    timeZone: "UTC",
}).toISOString();
// "2027-06-15T00:00:00.000Z"
```

## Edge cases

When today is the anniversary and `includeToday` is `true`, the result is the start of today. `false` moves to the following year. A February 29 date uses `leapDayBirthdayInCommonYears`. The result is the start of that calendar day in `timeZone`. A date that is not usable returns `undefined`.

## Related

- [`getAge`](../get-age/get-age.md)
- [`getAgeAsDuration`](../get-age-as-duration/get-age-as-duration.md)
- [`isLeapYear`](../is-leap-year/is-leap-year.md)
