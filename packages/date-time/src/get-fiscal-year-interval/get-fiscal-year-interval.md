# `getFiscalYearInterval`

Returns the half-open interval of a fiscal year.

## Import

```ts
import { getFiscalYearInterval } from "@sgx4u/date-time";
```

## Signature

```ts
function getFiscalYearInterval(
    getFiscalYearIntervalArguments: GetFiscalYearIntervalArgumentsType,
): IntervalType | undefined;
```

## Parameters

### `fiscalYear`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** The fiscal year label, such as 2027 for an April-to-March year.

### `fiscalYearStartMonth`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Month the fiscal year starts, from `1` through `12`. April is `4`.

### `fiscalYearLabel`

- **Type:** `"start-year" | "end-year"`
- **Required:** no
- **Default:** `"end-year"`
- **Meaning:** Which calendar year labels the fiscal year.

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** An IANA time zone name, `"UTC"`, or a fixed offset

## Examples

```ts
import { getFiscalYearInterval } from "@sgx4u/date-time";

getFiscalYearInterval({
    fiscalYear: 2027,
    fiscalYearStartMonth: 4,
    timeZone: "UTC",
}).start.toISOString();
// "2026-04-01T00:00:00.000Z"

getFiscalYearInterval({
    fiscalYear: 2027,
    fiscalYearStartMonth: 4,
    timeZone: "UTC",
}).end.toISOString();
// "2027-04-01T00:00:00.000Z"

getFiscalYearInterval({
    fiscalYear: 2026,
    fiscalYearStartMonth: 4,
    fiscalYearLabel: "start-year",
    timeZone: "UTC",
}).start.toISOString();
// "2026-04-01T00:00:00.000Z"
```

## Edge cases

A non-integer `fiscalYear`, or one outside the range of `Date`, returns `undefined`. Missing or invalid fiscal options or `timeZone` throws.

## Related

- [`getFiscalYear`](../get-fiscal-year/get-fiscal-year.md)
- [`getFiscalQuarter`](../get-fiscal-quarter/get-fiscal-quarter.md)
- [`isWithinInterval`](../is-within-interval/is-within-interval.md)
