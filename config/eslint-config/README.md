# @sgx4u/eslint-config

ESLint flat config for `@sgx4u` packages: typescript-eslint recommended, Prettier compatibility, the Turborepo undeclared-env check, and `type` aliases instead of `interface`. Unused variables and arguments that start with `_` are allowed.

It also checks three layout rules: an array type is written `Type[]`, a type is imported with its own `import type`, and in `src`, outside tests, a blank line comes before the `return` that ends a function of several statements and after an `if`, a loop, a `try` or a `switch` of several lines. This preset is a private workspace dev dependency.

## Usage

```js
import { definePackageConfig } from "@sgx4u/eslint-config";

export default definePackageConfig({
    runtime: "universal",
    rootDir: import.meta.dirname,
});
```

The repository root uses `defineRootConfig({ rootDir: import.meta.dirname })`. It is the `node` runtime and ignores `packages/**` and `config/**`, so each package lints itself.

`rootDir` must be absolute. It becomes `parserOptions.tsconfigRootDir`.

## Runtimes

| Runtime     | Globals                               | Imports                                                         |
| ----------- | ------------------------------------- | --------------------------------------------------------------- |
| `universal` | Web standards Node and browsers share | Node built-ins are rejected, with or without the `node:` prefix |
| `node`      | Node globals                          | Node built-ins are allowed                                      |

Under `src`, files use the bans of `runtime`. Files next to the config and under `scripts` and `turbo` use the `node` bans. Every runtime rejects a deep import of another `@sgx4u` package's `src/` or `dist/`.
