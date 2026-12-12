# `getAgeAsDuration`

Returns an age as years, months, and days.

## Import

```ts
import { getAgeAsDuration } from "@sgx4u/date-time";
```

## Signature

```ts
function getAgeAsDuration(
    getAgeAsDurationArguments: GetAgeArgumentsType,
): DurationType | undefined;
```

## Parameters

### `birthDate`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The start of the age.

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
import { getAgeAsDuration } from "@sgx4u/date-time";

getAgeAsDuration({
    birthDate: "2020-01-31",
    now: "2021-03-01T00:00:00Z",
    timeZone: "UTC",
});
// { years: 1, months: 1, days: 1 }

getAgeAsDuration({
    birthDate: "2020-01-31",
    now: "2020-01-31T12:00:00Z",
    timeZone: "UTC",
});
// {  }

getAgeAsDuration({
    birthDate: "2000-02-29",
    now: "2021-02-28T00:00:00Z",
    timeZone: "UTC",
    leapDayBirthdayInCommonYears: "february-28",
});
// { years: 21 }
```

## Edge cases

Invalid inputs return `undefined`, as for `getAge`. Months are counted from the birth day itself, so a birthday on the 31st stays on the last day of every shorter month. A February 29 birthday reached on March 1 counts its days from March 1, so `2000-02-29` to `2021-03-14` is `{ years: 21, days: 13 }`. `addDuration` would count from February 28 and land a day earlier. Unknown `leapDayBirthdayInCommonYears` or an invalid `timeZone` throws.

## Related

- [`getAge`](../get-age/get-age.md)
- [`getNextAnniversary`](../get-next-anniversary/get-next-anniversary.md)
- [`negateDuration`](../negate-duration/negate-duration.md)
