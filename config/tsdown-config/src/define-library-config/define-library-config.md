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
- **Meaning:** Fields that replace the matching preset fields. An array or a nested object replaces that preset value as a whole.

## Examples

```ts
defineLibraryConfig().platform;
// "neutral"

defineLibraryConfig({ platform: "node" }).platform;
// "node"
```
