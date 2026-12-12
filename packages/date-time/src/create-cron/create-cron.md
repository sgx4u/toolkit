# `createCron`

Builds cron functions with the same config as `createDateTime`.

## Import

```ts
import { createCron } from "@sgx4u/date-time/cron";
```

## Signature

```ts
function createCron<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): CronInstanceType<Config>;
```

## Parameters

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** The zone a schedule runs in. IANA time zone, `"UTC"`, or a fixed offset (`+05:30`, `+0530`, `+05`).

### `now`

- **Type:** `() => Date`
- **Required:** no
- **Default:** `() => new Date()`
- **Meaning:** Clock used when `getNextCronRuns` or `getPreviousCronRuns` does not pass `now`.

## Examples

```ts
const cron = createCron({ timeZone: "UTC" });
cron.getNextCronRuns({
    schedule: "0 9 * * *",
    now: "2026-06-15T08:00:00Z",
})?.[0]?.toISOString();
// "2026-06-15T09:00:00.000Z"
```

## Edge cases

Omitting `config` keeps the built-in defaults. The other `createDateTime` fields are checked and accepted, so one config object can serve every factory, but nothing here reads them. A field with the wrong type throws a `TypeError`. A time zone, locale, weekday, or other setting this runtime cannot use throws a `RangeError`.

## Related

- [`createDateTime`](../create-date-time/create-date-time.md) binds the same config for the root functions.
- [`parseCronExpression`](../parse-cron-expression/parse-cron-expression.md) parses one expression without a bound config.
