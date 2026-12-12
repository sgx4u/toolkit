# `parseUTCOffset`

Parses a UTC offset into minutes.

## Import

```ts
import { parseUTCOffset } from "@sgx4u/date-time";
```

## Signature

```ts
function parseUTCOffset(value: string): number | undefined;
```

## Parameters

### `value`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The candidate text.

## Examples

```ts
parseUTCOffset("Z");
// 0

parseUTCOffset("+05:30");
// 330

parseUTCOffset("+05");
// 300

parseUTCOffset("-08:00");
// -480
```

## Edge cases

Text that does not match returns `undefined`. Accepted forms are `Z`, `z`, `±HH:mm`, `±HHmm`, `±HH`, and the forms with seconds, `±HH:mm:ss` and `±HHmmss`, which give a fraction of a minute. `+5:30`, a bare `05:30`, `UTC`, and an hour or minute past the clock range return `undefined`. A value that is not a string throws `TypeError`. The result is a fixed number of minutes east of UTC.

## Related

- [`formatUTCOffset`](../format-utc-offset/format-utc-offset.md) writes minutes as offset text.
- [`getUTCOffset`](../get-utc-offset/get-utc-offset.md) reads the offset of an instant in a zone.
