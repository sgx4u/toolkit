# `loadConfig`

Reads `codemap.config.json`, checks it, fills the defaults and resolves every path against the config file's folder.

## Import

```ts
import { loadConfig } from "@sgx4u/codemap";
```

## Signature

```ts
function loadConfig(
    options?: LoadConfigOptionsType,
): Promise<CodemapConfigType>;
```

`CodemapConfigType` is the config with every default filled, `root`, `out.*` and each package's `directory` and `tsconfig` as absolute paths, and each package's `path` relative to the root with `/`. `include` and `exclude` stay globs with `/`, relative to each package folder.

## Parameters

### `configPath`

- **Type:** `string`
- **Required:** no
- **Default:** `"docs/graph/codemap.config.json"`
- **Meaning:** The config file, absolute or relative to `cwd`. A `\` is read as `/`.

### `cwd`

- **Type:** `string`
- **Required:** no
- **Default:** `process.cwd()`
- **Meaning:** The folder a relative `configPath` is resolved against. Nothing else depends on it: the paths inside the file resolve against the file's own folder.

## Examples

```ts
const config = await loadConfig();
config.packages[0]?.directory; // the absolute folder of the first package
config.staleness; // { facts: "error", body: "warning" } when the file leaves it out
```

```ts
try {
    await loadConfig({ configPath: "missing.json" });
} catch (error) {
    if (error instanceof CodemapConfigError) {
        error.message; // "Cannot read config /repo/missing.json: the file does not exist."
    }
}
```

## Edge cases

`root` and `out.*` are relative to the config file's folder, each package's `path` is relative to `root`, and `tsconfig` is relative to each package folder. So the result is the same from any working folder, and `"..\\.."` means the same as `"../.."`. A package `path` that leads outside `root` is rejected.

`require`, `staleness`, `prose` and `layout` may be left out, whole or in part, and get the defaults in the [config reference](../../../README.md#config). Every other key is required. Unknown keys are rejected at every level.

The function throws `CodemapConfigError` when the file is missing or unreadable, is not JSON, or breaks the schema. Its `message` names the file; for a schema failure it lists every problem as `<key path>: <rule>`, such as `packages[0].id: must start with "pkg:"`, and `issues` holds the same list. Issues come in Zod's order, which lists an object's unknown keys after its other problems. A `codemap` command that meets this error exits `2`.
