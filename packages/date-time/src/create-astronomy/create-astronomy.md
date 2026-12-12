# `createAstronomy`

Builds astronomy functions with the same config as `createDateTime`.

## Import

```ts
import { createAstronomy } from "@sgx4u/date-time/astronomy";
```

## Signature

```ts
function createAstronomy<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): AstronomyInstanceType<Config>;
```

## Parameters

### `timeZone`

- **Type:** `string`
- **Required:** no
- **Default:** The system time zone, read on each call.
- **Meaning:** The zone of the civil day that `getSunTimes` measures. IANA time zone, `"UTC"`, or a fixed offset (`+05:30`, `+0530`, `+05`).

## Examples

```ts
const astronomy = createAstronomy({ timeZone: "UTC" });
astronomy.getMoonPhase("2000-01-06T18:14:00.000Z")?.name;
// "new-moon"
```

## Edge cases

Omitting `config` keeps the built-in defaults. The other `createDateTime` fields are checked and accepted, so one config object can serve every factory, but nothing here reads them. A field with the wrong type throws a `TypeError`. A time zone, locale, weekday, or other setting this runtime cannot use throws a `RangeError`.

## Related

- [`createDateTime`](../create-date-time/create-date-time.md) binds the same config for the root functions.
- [`getMoonPhase`](../get-moon-phase/get-moon-phase.md) reads the moon phase without a bound config.
