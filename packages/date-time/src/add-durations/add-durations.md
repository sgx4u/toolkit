# `addDurations`

Adds two durations field by field.

## Import

```ts
import { addDurations } from "@sgx4u/date-time";
```

## Signature

```ts
function addDurations(
    addDurationsArguments: AddDurationsArgumentsType,
): DurationType | undefined;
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

## Examples

```ts
addDurations({ first: { hours: 1 }, second: { minutes: 30 } });
// { hours: 1, minutes: 30 }

addDurations({ first: { months: 11 }, second: { months: 1 } });
// { months: 12 }
```

## Edge cases

The sum must share one sign. `{ hours: 1 }` plus `{ days: -1 }` has no duration and returns `undefined`, like a duration that is not usable. A fraction can sit only on the smallest field, so when the sum would put one elsewhere, the clock fields are written again in hours, minutes, seconds, and milliseconds: 1.5 hours plus 30 minutes is `{ hours: 2 }`. Months are not carried into years: 11 months plus 1 month is 12 months.

## Related

- [`addDuration`](../add-duration/add-duration.md) applies a duration to a date.
- [`negateDuration`](../negate-duration/negate-duration.md) flips the sign of every field.
