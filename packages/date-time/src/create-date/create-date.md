# `createDate`

Builds the instant for wall-clock fields in a time zone.

## Import

```ts
import { createDate } from "@sgx4u/date-time";
```

## Signature

```ts
function createDate(
    createDateArguments: CreateDateArgumentsType,
): Date | undefined;
```

## Parameters

### `year`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:**

### `month`

- **Type:** `number`
- **Required:** no
- **Default:**
- **Meaning:**

### `day`

- **Type:** `number`
- **Required:** no
- **Default:**
- **Meaning:**

### `hour`

- **Type:** `number`
- **Required:** no
- **Default:**
- **Meaning:**

### `minute`

- **Type:** `number`
- **Required:** no
- **Default:**
- **Meaning:**

### `second`

- **Type:** `number`
- **Required:** no
- **Default:**
- **Meaning:**

### `millisecond`

- **Type:** `number`
- **Required:** no
- **Default:**
- **Meaning:**

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

### `disambiguation`

- **Type:** `DisambiguationType`
- **Required:** no
- **Default:** `"compatible"`
- **Meaning:** Which instant to use at a daylight-saving gap or overlap.

## Examples

```ts
createDate({
    year: 2026,
    month: 11,
    day: 26,
    hour: 9,
    timeZone: "Asia/Kolkata",
})?.toISOString();
// "2026-11-26T03:30:00.000Z"
```

## Edge cases

Invalid or out-of-range parts, or a result outside the range of `Date`, return `undefined`. An unusable `timeZone` or `disambiguation` throws `RangeError`. `"reject"` throws on a daylight-saving gap or overlap.

## Related

- [`getDateParts`](../get-date-parts/get-date-parts.md) reads the fields back.
- [`toDate`](../to-date/to-date.md) accepts a string or timestamp.
