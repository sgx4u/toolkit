# `formatISODuration`

Formats a duration as an ISO 8601 duration.

## Import

```ts
import { formatISODuration } from "@sgx4u/date-time";
```

## Signature

```ts
function formatISODuration(duration: DurationType): string | undefined;
```

## Parameters

### `duration`

- **Type:** `DurationType`
- **Required:** yes
- **Default:**
- **Meaning:** The duration to format.

## Examples

```ts
formatISODuration({ hours: 1, minutes: 30 });
// "PT1H30M"

formatISODuration({});
// "PT0S"

formatISODuration({ days: -1, hours: -2 });
// "-P1DT2H"

formatISODuration({ years: 1, months: 2, days: 29 });
// "P1Y2M29D"
```

## Edge cases

A zero duration is `PT0S`. One week is `P1W`. `1` second and `250` milliseconds is `PT1.25S`, written without float noise, and `parseISODuration` reads the text back to the same length. Mixed signs, or a value that is not a duration, return `undefined`, and so does a field that is too large to write without an exponent, such as `1e21`, because ISO 8601 has no text for it.

## Related

- [`parseISODuration`](../parse-iso-duration/parse-iso-duration.md) reads an ISO 8601 duration.
- [`formatDuration`](../format-duration/format-duration.md) writes the duration for people.
