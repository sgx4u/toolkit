# `getNextCronRuns`

Returns the next times a cron schedule fires.

## Import

```ts
import { getNextCronRuns } from "@sgx4u/date-time/cron";
```

## Signature

```ts
function getNextCronRuns(
    getNextCronRunsArguments: GetNextCronRunsArgumentsType,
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

### `endDate`

- **Type:** `DateInputType`
- **Required:** no
- **Default:**
- **Meaning:** The search stops at this instant. A run at `endDate` is excluded.

### `now`

- **Type:** `DateInputType`
- **Required:** no
- **Default:** `Date.now()`, read on each call.
- **Meaning:** The instant to use instead of the current time. A run at this instant is included.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
import { getNextCronRuns } from "@sgx4u/date-time/cron";

getNextCronRuns({
    schedule: "0 9 * * *",
    now: "2026-11-26T08:00:00Z",
    timeZone: "UTC",
})?.[0]?.toISOString();
// "2026-11-26T09:00:00.000Z"

getNextCronRuns({
    schedule: "0 9 * * 1-5",
    now: "2026-11-26T08:00:00Z",
    timeZone: "UTC",
    count: 2,
})?.map((date) => date.toISOString());
// ["2026-11-26T09:00:00.000Z", "2026-11-27T09:00:00.000Z"]

getNextCronRuns({
    schedule: "@reboot",
    now: "2026-11-26T08:00:00Z",
    timeZone: "UTC",
});
// undefined

getNextCronRuns({
    schedule: "0 9 * * *",
    now: "2026-11-26T08:00:00Z",
    timeZone: "UTC",
    endDate: "2026-11-26T09:00:00Z",
});
// []
```

## Edge cases

Runs are oldest first. A wall time skipped by daylight saving does not run, and a repeated wall time runs once, at the earlier instant. The search stops at `endDate` and after 400 years, a whole cycle of the Gregorian calendar, so `0 0 29 2 *` is found even when the next leap day is eight years away across a century year. A schedule that never matches, such as `0 0 30 2 *`, is ruled out without walking those years. A run at `now` is included. A `now` that has a fractional second is past the run of that second, so `09:00:00.344` does not return the 09:00:00 run. A valid schedule with no run returns `[]`. An expression that does not parse, including `@reboot`, an object that is not a parsed schedule, and a `now` or `endDate` that is not a date return `undefined`. A `schedule` that is neither a string nor an object throws `TypeError`. `31W` in a month with 30 days skips that month, as `31` does. A run past the end of the `Date` range is not returned. `count` outside 1 through 1000 and an unusable `timeZone` throw `RangeError`. Options are checked before the schedule, so a bad `count` throws even for an expression that does not parse.

## Related

- [`getPreviousCronRuns`](../get-previous-cron-runs/get-previous-cron-runs.md)
- [`isValidCronExpression`](../is-valid-cron-expression/is-valid-cron-expression.md)
- [`parseCronExpression`](../parse-cron-expression/parse-cron-expression.md)
