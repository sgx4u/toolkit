# `describeCronExpression`

Describes a cron expression in English.

## Import

```ts
import { describeCronExpression } from "@sgx4u/date-time/cron";
```

## Signature

```ts
function describeCronExpression(
    describeCronExpressionArguments: DescribeCronExpressionArgumentsType,
): string | undefined;
```

## Parameters

### `schedule`

- **Type:** `string | CronScheduleType`
- **Required:** yes
- **Default:**
- **Meaning:** A cron expression or a parsed schedule.

### `hourCycle`

- **Type:** `"h12" | "h23"`
- **Required:** no
- **Default:** `"h12"`
- **Meaning:** `"h12"` writes AM and PM. `"h23"` writes hours from 00 through 23.

## Examples

```ts
describeCronExpression({ schedule: "0 9 * * 1-5" });
// "At 09:00 AM, Monday through Friday"

describeCronExpression({ schedule: "0 9 * * 1-5", hourCycle: "h23" });
// "At 09:00, Monday through Friday"

describeCronExpression({ schedule: "0 0 29 2 *" });
// "At 12:00 AM, on the 29th, in February"

describeCronExpression({ schedule: "0 0 * * 0" });
// "At 12:00 AM, Sunday"

describeCronExpression({ schedule: "*/15 9-17 * * 1-5" });
// "Every 15 minutes past hours 09 through 17, Monday through Friday"

describeCronExpression({ schedule: "0 9 1 * 1" });
// "At 09:00 AM, on the 1st or on Monday"

describeCronExpression({ schedule: "0 9 L,L-2 * *" });
// "At 09:00 AM, on the last day of the month and on the third-to-last day of the month"
```

## Edge cases

Every field is written: seconds, minutes, hours, the day of the month with `L`, `L-n`, `W`, and `LW`, the month, and the day of the week with `#` and `nL`. Two schedules that fire at different times read differently. When both the day of the month and the day of the week are restricted, either one is enough, and the text joins them with `or`. A schedule that fires only at one time has the time first, as in `At 09:00 AM`, with seconds when they are not zero. Text that does not parse, including an empty string, returns `undefined`, and so does an object that is not a parsed schedule. Values that repeat evenly from zero read as `Every 15 minutes`, a run of three or more as `Monday through Wednesday`, and a run of two as `Monday and Tuesday`. A day of the month reads as `on the 29th`, and `L-1` as `the second-to-last day of the month`. An unknown `hourCycle` throws `RangeError`. A `schedule` that is neither a string nor an object throws `TypeError`. A parsed `CronScheduleType` is described the same way as its expression.

## Related

- [`parseCronExpression`](../parse-cron-expression/parse-cron-expression.md) returns the schedule this function describes.
- [`doesCronMatch`](../does-cron-match/does-cron-match.md) tests one instant against a schedule.
- [`getNextCronRuns`](../get-next-cron-runs/get-next-cron-runs.md) lists the next times a schedule fires.
