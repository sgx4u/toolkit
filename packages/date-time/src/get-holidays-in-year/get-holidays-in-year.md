# `getHolidaysInYear`

Expands holiday rules for one Gregorian year.

## Import

```ts
import { getHolidaysInYear } from "@sgx4u/date-time";
```

## Signature

```ts
function getHolidaysInYear(
    getHolidaysInYearArguments: GetHolidaysInYearArgumentsType,
): HolidayType[] | undefined;
```

## Parameters

### `year`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** The Gregorian year.

### `rules`

- **Type:** `readonly HolidayRuleType[]`
- **Required:** yes
- **Default:**
- **Meaning:** The rules to expand.

## Examples

```ts
import { getHolidaysInYear } from "@sgx4u/date-time";

getHolidaysInYear({
    year: 2026,
    rules: [{ name: "Christmas", date: { kind: "fixed", month: 12, day: 25 } }],
});
// [{ name: "Christmas", type: "public", date: { year: 2026, month: 12, day: 25 }, observedDate: { year: 2026, month: 12, day: 25 } }]

getHolidaysInYear({
    year: 2026,
    rules: [
        { name: "Christmas", date: { kind: "fixed", month: 12, day: 25 } },
        { name: "New Year", date: { kind: "fixed", month: 1, day: 1 } },
    ],
}).map((holiday) => holiday.name);
// ["New Year", "Christmas"]

getHolidaysInYear({
    year: 2026,
    rules: [{ name: "Good Friday", date: { kind: "easter-offset", days: -2 } }],
})[0]?.date;
// { year: 2026, month: 4, day: 3 }
```

## Edge cases

A non-integer `year` returns `undefined`. Each holiday is listed with the year of its own date, even when its observed day falls in the neighbouring year, so a New Year's Day observed on 31 December is listed with the following year. A holiday that stays on its own date is placed before substitutes, so a substitute day never takes a day another holiday owns. A fixed rule for 29 February has no holiday in a year without it. A non-array `rules` throws `TypeError`. A rule with the wrong shape, or out of range, throws with its path.

## Related

- [`getHoliday`](../get-holiday/get-holiday.md)
- [`isHoliday`](../is-holiday/is-holiday.md)
- [`getObservedDate`](../get-observed-date/get-observed-date.md)
