# `findDatesInText`

Finds English date phrases in a longer text.

## Import

```ts
import { findDatesInText } from "@sgx4u/date-time/natural-language";
```

## Signature

```ts
function findDatesInText(
    findDatesInTextArguments: FindDatesInTextArgumentsType,
): FoundDateType[];
```

## Parameters

### `text`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The text to scan.

### `preferFuture`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** When `true`, month-day phrases without a year choose the next date.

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
const tomorrow = findDatesInText({
    text: "See you tomorrow",
    now: "2026-11-26T12:00:00Z",
    timeZone: "UTC",
});
tomorrow[0]?.text; // "tomorrow"
tomorrow[0]?.index; // 8
tomorrow[0]?.start.toISOString(); // "2026-11-27T00:00:00.000Z"

findDatesInText({
    text: "Dec 25",
    now: "2026-12-26T00:00:00Z",
    timeZone: "UTC",
})[0]?.start.toISOString();
// "2027-12-25T00:00:00.000Z"

findDatesInText({
    text: "Dec 25",
    now: "2026-12-26T00:00:00Z",
    timeZone: "UTC",
    preferFuture: false,
})[0]?.start.toISOString();
// "2026-12-25T00:00:00.000Z"
```

`from Monday to Wednesday` with `now` at 26 November 2026 12:00 UTC has `start` `2026-11-30T00:00:00.000Z` and `end` `2026-12-03T00:00:00.000Z`.

## Edge cases

Unrecognized text returns `[]`. A phrase must end at a word boundary, so `nowhere` is not `now` and `next weekend` is not `next week`. A clock is part of the match only when it is a time, as in `tomorrow at 5`, `tomorrow 5pm`, or `tomorrow at noon`, so `tomorrow 2 apples` matches `tomorrow`. A match never starts or ends with a space (the space before `pm` belongs to the match only when `pm` is there), and `text.slice(index, index + match.text.length)` is the match text. A year after a comma is kept, as in `Dec 25, 2027`. `text` must be a string; any other type throws `TypeError`. An unusable `now` returns `[]`. A date written as `YYYY-MM-DD` is midnight in `timeZone`. In `America/New_York`, `2024-03-10` starts at `2024-03-10T05:00:00.000Z` and `2024-03-11` starts at `2024-03-11T04:00:00.000Z`.

## Related

- [`parseNaturalDate`](../parse-natural-date/parse-natural-date.md) parses one English date phrase.
- [`parseNaturalDateRange`](../parse-natural-date-range/parse-natural-date-range.md) parses one English range.
