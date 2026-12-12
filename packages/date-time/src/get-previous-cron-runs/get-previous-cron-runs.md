# `getPreviousCronRuns`

Returns earlier times a cron schedule fired, newest first.

## Import

```ts
import { getPreviousCronRuns } from "@sgx4u/date-time/cron";
```

## Signature

```ts
function getPreviousCronRuns(
    getPreviousCronRunsArguments: GetPreviousCronRunsArgumentsType,
): Date[] | undefined;
```

## Parameters

### `schedule`

- **Type:** `string | CronScheduleType`
- **Required:** yes
- **Default:**
- **Meaning:** A cron expression or a parsed schedule.

### `count`

- **Type:** `number`
- **Required:** no
- **Default:** `1`
- **Meaning:** How many runs to return.

### `startDate`

- **Type:** `DateInputType`
- **Required:** no
- **Default:**
- **Meaning:** The search stops here. A run at this instant is excluded, so `startDate` is exclusive.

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
import { getPreviousCronRuns } from "@sgx4u/date-time/cron";

getPreviousCronRuns({
    schedule: "0 9 * * *",
    now: "2026-11-26T10:00:00Z",
    timeZone: "UTC",
})?.[0]?.toISOString();
// "2026-11-26T09:00:00.000Z"

getPreviousCronRuns({
    schedule: "0 9 * * *",
    now: "2026-11-26T10:00:00Z",
    timeZone: "UTC",
    count: 2,
})?.map((date) => date.toISOString());
// ["2026-11-26T09:00:00.000Z", "2026-11-25T09:00:00.000Z"]

getPreviousCronRuns({
    schedule: "@reboot",
    now: "2026-11-26T10:00:00Z",
    timeZone: "UTC",
});
// undefined
```

## Edge cases

The newest run is first. A run at `now` is not included. A wall time skipped by daylight saving does not run, and a repeated wall time runs once, at the earlier instant, as in [`getNextCronRuns`](../get-next-cron-runs/get-next-cron-runs.md). A valid schedule with no run returns `[]`. An expression that does not parse, including `@reboot`, an object that is not a parsed schedule, and a `now` or `startDate` that is not a date return `undefined`. A `schedule` that is neither a string nor an object throws `TypeError`. `31W` in a month with 30 days skips that month. A run before the start of the `Date` range is not returned. `count` outside 1 through 1000 and an unusable `timeZone` throw `RangeError`. Options are checked before the schedule. The backward search stops at `startDate` and 400 years before `now`, the same span `getNextCronRuns` looks ahead. It builds the runs newest first, so a schedule that runs every second is cheap.

## Related

- [`getNextCronRuns`](../get-next-cron-runs/get-next-cron-runs.md)
- [`isValidCronExpression`](../is-valid-cron-expression/is-valid-cron-expression.md)
- [`parseCronExpression`](../parse-cron-expression/parse-cron-expression.md)
