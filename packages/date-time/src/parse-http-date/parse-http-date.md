# `parseHttpDate`

Parses an HTTP date in IMF-fixdate, RFC 850, or asctime form.

## Import

```ts
import { parseHttpDate } from "@sgx4u/date-time";
```

## Signature

```ts
function parseHttpDate(value: string): Date | undefined;
```

## Parameters

### `value`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The candidate text.

## Examples

```ts
parseHttpDate("Thu, 26 Nov 2026 22:00:00 GMT")?.toISOString();
// "2026-11-26T22:00:00.000Z"

parseHttpDate("Saturday, 01-Jan-77 00:00:00 GMT")?.toISOString();
// "1977-01-01T00:00:00.000Z" when the clock reads 2026

parseHttpDate("Thu Nov  5 00:00:00 2026")?.toISOString();
// "2026-11-05T00:00:00.000Z"

parseHttpDate("not a date");
// undefined
```

## Edge cases

Text that does not match returns `undefined`. The weekday must agree with the calendar day, the clock must be a real time, and IMF-fixdate requires `GMT`. A two-digit RFC 850 year is the latest year with those last two digits that is not more than 50 years after the current year, as RFC 9110 requires. With the clock in 2026, `70` is 2070 and `77` is 1977. The day in RFC 850 has two digits. A value that is not a string throws `TypeError`. Every accepted form is GMT.

## Related

- [`formatHttpDate`](../format-http-date/format-http-date.md) writes an IMF-fixdate in GMT.
- [`parseRfc2822Date`](../parse-rfc2822-date/parse-rfc2822-date.md) reads an email date header.
