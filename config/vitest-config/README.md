# @sgx4u/vitest-config

Vitest preset: Node environment, tests in `src/**/*.test.ts`.

[`definePackageVitestConfig`](./src/define-package-vitest-config/define-package-vitest-config.ts) is the preset; its JSDoc says what `options` replaces. It is listed in [FUNCTIONS.md](./FUNCTIONS.md).

Universal and node packages use this environment. The test runner is Node. Which imports the source may use is enforced by `@sgx4u/eslint-config`.

This package's export map lists `@sgx4u/source` before `import`, pointing at `src/index.ts`. TypeScript uses that condition when `customConditions` includes `@sgx4u/source`, which `@sgx4u/tsconfig/base.json` sets. Other resolvers load `dist`.

`vitest` is a peer dependency at `^5.0.0`. This preset is a workspace dev dependency. It is not published.

## Usage

```ts
import { definePackageVitestConfig } from "@sgx4u/vitest-config";

export default definePackageVitestConfig();
```
