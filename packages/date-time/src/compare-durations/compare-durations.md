# `compareDurations`

Compares two durations by their length.

## Import

```ts
import { compareDurations } from "@sgx4u/date-time";
```

## Signature

```ts
function compareDurations(
    compareDurationsArguments: CompareDurationsArgumentsType,
): -1 | 0 | 1 | undefined;
```

## Parameters

### `first`

- **Type:** `DurationType`
- **Required:** yes
- **Default:**
- **Meaning:** The first duration.

### `second`

- **Type:** `DurationType`
- **Required:** yes
- **Default:**
- **Meaning:** The second duration.

### `relativeTo`

- **Type:** `DateInputType`
- **Required:** no
- **Default:**
- **Meaning:** The instant used when either duration has months or years.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
compareDurations({ first: { hours: 2 }, second: { minutes: 90 } });
// 1

compareDurations({
    first: { months: 1 },
    second: { days: 29 },
    relativeTo: "2024-01-31T00:00:00Z",
    timeZone: "UTC",
});
// 0
```

## Edge cases

Months or years without `relativeTo` throw `RangeError`. The error names `first` or `second`, whichever duration has those units. A bad duration or `relativeTo` returns `undefined`, and so does a length too large for a number. One calendar day can be shorter than 24 elapsed hours across a daylight-saving gap when `relativeTo` is set. An unusable `timeZone` throws `RangeError`, even without `relativeTo`.

## Related

- [`durationToMilliseconds`](../duration-to-milliseconds/duration-to-milliseconds.md) measures one duration.
- [`addDurations`](../add-durations/add-durations.md) adds two durations field by field.
