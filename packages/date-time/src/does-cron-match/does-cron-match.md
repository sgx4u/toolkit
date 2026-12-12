# `doesCronMatch`

Reports whether a schedule fires at a date.

## Import

```ts
import { doesCronMatch } from "@sgx4u/date-time/cron";
```

## Signature

```ts
function doesCronMatch(
    doesCronMatchArguments: DoesCronMatchArgumentsType,
): boolean;
```

## Parameters

### `schedule`

- **Type:** `string | CronScheduleType`
- **Required:** yes
- **Default:**
- **Meaning:** A cron expression or a parsed schedule.

### `date`

- **Type:** `DateInputType`
- **Required:** yes
- **Default:**
- **Meaning:** The instant to test.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
doesCronMatch({
    schedule: "0 9 * * *",
    date: "2026-11-26T09:00:00Z",
    timeZone: "UTC",
});
// true

doesCronMatch({
    schedule: "0 9 * * *",
    date: "2026-11-26T09:01:00Z",
    timeZone: "UTC",
});
// false

doesCronMatch({
    schedule: "0 0 29 2 *",
    date: "2024-02-29T00:00:00Z",
    timeZone: "UTC",
});
// true

doesCronMatch({
    schedule: "30 1 * * *",
    date: "2024-11-03T05:30:00Z",
    timeZone: "America/New_York",
});
// true

doesCronMatch({
    schedule: "30 1 * * *",
    date: "2024-11-03T06:30:00Z",
    timeZone: "America/New_York",
});
// false
```

## Edge cases

When both the day of the month and the day of the week are restricted, either field matching is enough. An expression that does not parse returns `false`. A date that is not usable returns `false`. A date with a fractional second returns `false`, because a schedule fires on whole seconds. This agrees with [`getNextCronRuns`](../get-next-cron-runs/get-next-cron-runs.md): a repeated wall time fires once, at the earlier instant. On the New York fall-back, `2024-11-03T05:30:00Z` matches `30 1 * * *` and the repeat at `2024-11-03T06:30:00Z` does not. The skipped 02:30 on `2024-03-10` does not match `30 2 * * *`. A `schedule` that is neither a string nor an object throws `TypeError`, and an object that is not a parsed schedule returns `false`. An unusable `timeZone` throws `RangeError`, and it is checked before the schedule.

## Related

- [`describeCronExpression`](../describe-cron-expression/describe-cron-expression.md) writes the schedule in English.
- [`parseCronExpression`](../parse-cron-expression/parse-cron-expression.md) returns a `CronScheduleType`.
- [`getNextCronRuns`](../get-next-cron-runs/get-next-cron-runs.md) lists the next times a schedule fires.
