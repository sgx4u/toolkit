# @sgx4u/vitest-config

Vitest preset: Node environment, tests in `src/**/*.test.ts`.

[`definePackageVitestConfig`](./src/define-package-vitest-config/define-package-vitest-config.md) is the preset. [`assertOptionsContract`](./src/assert-options-contract/assert-options-contract.md) is a test helper that checks how functions reject options that are not an object. The parameter lists are in [FUNCTIONS.md](./FUNCTIONS.md).

Universal, edge, and node packages use this environment. The test runner is Node. Which imports the source may use is enforced by `@sgx4u/eslint-config`.

This package's export map lists `@sgx4u/source` before `import`, pointing at `src/index.ts`. TypeScript uses that condition when `customConditions` includes `@sgx4u/source`, which `@sgx4u/tsconfig/base.json` sets. Other resolvers load `dist`. `types` stays under `import`, after `@sgx4u/source`, so the source condition stays reachable.

`vitest` is a peer dependency at `^5.0.0`. This preset is a workspace dev dependency. It is not published.

## Usage

```ts
import { definePackageVitestConfig } from "@sgx4u/vitest-config";

export default definePackageVitestConfig();
```

## API

```ts
function definePackageVitestConfig(options?: ViteUserConfig): ViteUserConfig;

function assertOptionsContract(
    entries: readonly OptionsContractEntryType[],
): Promise<void>;
```

`options` defaults to an empty object.

### `test.environment`

- **Default:** `"node"`

### `test.include`

- **Default:** `["src/**/*.test.ts"]`

Pass a plain config object to override one field. A `test` object replaces defaults one field at a time, so `environment` stays `node` unless the caller sets it. Other top-level fields are copied onto the result. `options` is left unchanged.

A function, a promise, an array, `null`, or a primitive such as a string or a number throws `TypeError`. The message names `options` and the received value. Those values would skip the Node environment and the `src/**/*.test.ts` include.

## Fuzz runs

`FUZZ_RUNS` and `FUZZ_SEED` in the environment change the property tests of one run, in every package and without a change to a test:

```bash
FUZZ_RUNS=100 pnpm --filter @sgx4u/<name> test
```

- `FUZZ_RUNS` multiplies the number of runs of each `fc.assert`. It is a positive integer.
- `FUZZ_SEED` replaces the seed of each `fc.assert`. It is a 32-bit integer. Use it to repeat a failure that `pnpm verify:package <name> --fuzz` printed.
- Either one sets `test.testTimeout` to 0, so a long run does not fail on time. A timeout written in a test itself still counts, so set a longer one in `vitest.config.ts` instead.
- Without them, the config is the same as before. Any other value throws `RangeError`.
