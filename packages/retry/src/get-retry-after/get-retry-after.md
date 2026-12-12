# `getRetryAfter`

Returns the `Retry-After` delay in milliseconds.

## Import

```ts
import { getRetryAfter } from "@sgx4u/retry";
```

## Signature

```ts
function getRetryAfter(
    source: Response | Headers | string | null | undefined,
    options?: GetRetryAfterOptionsType,
): number | undefined;
```

## Parameters

### `source`

- **Type:** `Response | Headers | string | null | undefined`
- **Required:** yes
- **Default:**
- **Meaning:** A response, its headers, or the `Retry-After` value itself. A string is delta-seconds or an HTTP date, not `retry-after-ms`, so `"1500"` is 1500 seconds.

### `now`

- **Type:** `number`
- **Required:** no
- **Default:** `Date.now()` on each call
- **Meaning:** Milliseconds since the Unix epoch, used to turn an HTTP date into a delay.

## Examples

```ts
getRetryAfter("2", { now: 0 });
// 2000

getRetryAfter("Thu, 26 Nov 2026 22:00:02 GMT", {
    now: Date.parse("2026-11-26T22:00:00.000Z"),
});
// 2000

getRetryAfter(new Headers({ "retry-after-ms": "1500", "retry-after": "10" }), {
    now: 0,
});
// 1500
```

## Edge cases

`retry-after-ms` is milliseconds and wins when it parses. `Retry-After` is delta-seconds or an HTTP date from `parseHttpDate`. A negative number or a date in the past returns 0. Malformed text, `null`, `undefined`, and a value that is neither headers nor a string return `undefined`. `now` that is not a finite number throws `RangeError`. `now` that is not a number throws `TypeError`.

## Related

- [`getRateLimitReset`](../get-rate-limit-reset/get-rate-limit-reset.md) also reads provider reset headers and returns the longest wait.
- [`retry`](../retry/retry.md) treats this delay as a minimum when `respectRetryAfter` is true.
