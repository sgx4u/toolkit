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
- **Meaning:** Fields copied onto the result. Fields on `test` replace the preset test fields one at a time, so `environment` stays `"node"` and `include` stays `["src/**/*.test.ts"]` unless the caller sets that field.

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
