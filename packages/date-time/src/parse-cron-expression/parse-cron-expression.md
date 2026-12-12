# `parseCronExpression`

Parses a cron expression.

## Import

```ts
import { parseCronExpression } from "@sgx4u/date-time/cron";
```

## Signature

```ts
function parseCronExpression(
    parseCronExpressionArguments: ParseCronExpressionArgumentsType,
): CronScheduleType | undefined;
```

## Parameters

### `expression`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The cron text.

### `seconds`

- **Type:** `"none" | "optional" | "required"`
- **Required:** no
- **Default:** `"optional"`
- **Meaning:** `"optional"` accepts five or six fields. `"required"` accepts six. `"none"` accepts five. A nickname such as `@daily` is accepted in every mode.

## Examples

```ts
parseCronExpression({ expression: "0 9 * * 1-5" })?.hours;
// [9]

parseCronExpression({ expression: "@daily" })?.hours;
// [0]

parseCronExpression({ expression: "0 9 * * 1-5", seconds: "required" });
// undefined

parseCronExpression({ expression: "5/15 * * * *" })?.minutes;
// [5, 20, 35, 50]

parseCronExpression({ expression: "0 0 L,L-2 * *" })?.lastDayOffsets;
// [0, 2]

parseCronExpression({ expression: "@reboot" });
// undefined
```

## Edge cases

Text that is not a cron expression returns `undefined`. Five fields are minute, hour, day of month, month, and day of week. A sixth leading field is seconds. `?`, lists, ranges, steps, month and weekday names, `L`, `L-n`, `W`, `LW`, `#`, and `nL` are accepted. A list of last days, such as `L,L-2`, keeps every offset in `lastDayOffsets`. Numbers are plain digits: `0x5`, `1e1`, and `+5` return `undefined`. A step after a single number, as in `5/15`, runs from that number to the end of the field, so it is `5,20,35,50` for minutes. `@yearly`, `@annually`, `@monthly`, `@weekly`, `@daily`, `@midnight`, and `@hourly` expand to six-field expressions and are accepted with every `seconds` mode. `@reboot` returns `undefined`. A list of nearest weekdays, as in `1W,15W`, is not supported and returns `undefined`. A step in a day field, as in `*/2`, counts as a restriction, so when the day of the month and the day of the week are both given, a day matches when either does. With `"required"`, a five-field expression returns `undefined`. With `"none"`, a six-field expression returns `undefined`. A value that is not a string throws `TypeError`. An unknown `seconds` mode throws `RangeError`.

## Related

- [`isValidCronExpression`](../is-valid-cron-expression/is-valid-cron-expression.md) reports whether text is a cron expression.
- [`describeCronExpression`](../describe-cron-expression/describe-cron-expression.md) describes a schedule in English.
- [`doesCronMatch`](../does-cron-match/does-cron-match.md) reports whether a schedule fires at a date.
