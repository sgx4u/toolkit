# `createHolidayPredicate`

Builds a holiday predicate that caches each year the first time it is asked.

## Import

```ts
import { createHolidayPredicate } from "@sgx4u/date-time";
```

## Signature

```ts
function createHolidayPredicate(
    createHolidayPredicateArguments: CreateHolidayPredicateArgumentsType,
): (date: Date) => boolean;
```

## Parameters

### `rules`

- **Type:** `readonly HolidayRuleType[]`
- **Required:** yes
- **Default:**
- **Meaning:** The holiday rules.

### `matchObservedDate`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Match the observed substitute day. When false, only the original date matches.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
const isIndianHoliday = createHolidayPredicate({
    rules: [
        { name: "Republic Day", date: { kind: "fixed", month: 1, day: 26 } },
    ],
    timeZone: "Asia/Kolkata",
});
isIndianHoliday(new Date("2026-01-25T18:30:00Z")); // true
```

## Edge cases

`rules` that is not an array throws `TypeError`, and so does a rule with the wrong shape; a rule out of range, such as 30 February, or an unusable `timeZone`, throws `RangeError`. The predicate returns `false` for a value that is not a real date. It is for your own checks: a business calendar takes a list of holidays, so build that list with `getHolidaysInYear` or a country's holidays for the years you need. An observed day in the neighbouring year matches, so 2021-12-31 is New Year's Day 2022 observed when 1 January falls on a Saturday.

## Related

- [`getHoliday`](../get-holiday/get-holiday.md) looks up one holiday on a date.
- [`isHoliday`](../is-holiday/is-holiday.md) reports whether a date is a holiday.
