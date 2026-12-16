# `defineLibraryConfig`

Returns a tsdown config for a library that publishes ESM and CommonJS.

## Import

```ts
import { defineLibraryConfig } from "@sgx4u/tsdown-config";
```

## Signature

```ts
function defineLibraryConfig(options?: UserConfig): UserConfig;
```

`UserConfig` is the config object type from `tsdown`.

## Parameters

### `options`

- **Type:** `UserConfig`
- **Required:** no
- **Default:** `{}`
- **Meaning:** Fields that replace the matching preset fields. An array or a nested object replaces that preset value as a whole. A field set to `undefined` also replaces the preset, because `options` is spread over it. `fixedExtension` stays `false` when it is left unset, including when `platform` is set.

## Examples

```ts
defineLibraryConfig().platform;
// "neutral"

defineLibraryConfig().format;
// ["esm", "cjs"]

defineLibraryConfig({ platform: "node" }).platform;
// "node"

defineLibraryConfig({ platform: "node" }).fixedExtension;
// false
```

## Edge cases

A missing argument and `undefined` use the default empty object, so every preset field stays. An empty object does the same. A field set to `undefined` on a provided options object replaces that preset field. A function, a promise, an array, `null`, or a primitive such as a string or a number throws `TypeError`. The message names `options` and the received value. Those values are rejected because spreading them would drop the caller's overrides and return the preset alone.
