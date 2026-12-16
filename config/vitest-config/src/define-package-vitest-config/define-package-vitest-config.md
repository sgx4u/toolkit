# `definePackageVitestConfig`

Returns a Vitest config for package tests run on Node.

## Import

```ts
import { definePackageVitestConfig } from "@sgx4u/vitest-config";
```

## Signature

```ts
function definePackageVitestConfig(options?: ViteUserConfig): ViteUserConfig;
```

`ViteUserConfig` is the config object type from `vitest/config`.

## Parameters

### `options`

- **Type:** `ViteUserConfig`
- **Required:** no
- **Default:** `{}`
- **Meaning:** Fields copied onto the result. Fields on `test` replace the preset test fields one at a time, so `environment` stays `"node"` and `include` stays `["src/**/*.test.ts"]` unless the caller sets that field. A field set to `undefined` also replaces the preset, because the objects are spread.

## Examples

```ts
definePackageVitestConfig().test?.environment;
// "node"

definePackageVitestConfig().test?.include;
// ["src/**/*.test.ts"]

definePackageVitestConfig({
    test: { include: ["other.test.ts"] },
}).test?.environment;
// "node"

definePackageVitestConfig({
    test: { include: ["other.test.ts"] },
}).test?.include;
// ["other.test.ts"]
```

## Environment

`FUZZ_RUNS` and `FUZZ_SEED` in the environment change the property tests of one run, in every package and without a change to a test:

```bash
FUZZ_RUNS=100 pnpm --filter @sgx4u/<name> test
```

- `FUZZ_RUNS` multiplies the number of runs of each `fc.assert`. It is a positive integer.
- `FUZZ_SEED` replaces the seed of each `fc.assert`. It is a 32-bit integer. Use it to repeat a failure that `pnpm verify:package <name> --fuzz` printed.
- Either one sets `test.testTimeout` to 0, so a long run does not fail on time. A timeout written in a test itself still counts, so set a longer one in `vitest.config.ts` instead.
- Without them, the config is the same as before. Any other value throws `RangeError`.

## Edge cases

A missing argument and `undefined` use the default empty object. The environment stays `"node"` and the include stays `["src/**/*.test.ts"]`. A field set to `undefined` on a provided `test` object replaces that preset field. A function, a promise, an array, `null`, or a primitive such as a string or a number throws `TypeError`. The message names `options` and the received value. Those values are rejected because returning them unchanged would skip the Node environment and the `src/**/*.test.ts` include.
