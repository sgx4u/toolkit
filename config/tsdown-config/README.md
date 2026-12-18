# @sgx4u/tsdown-config

tsdown preset for published `@sgx4u` libraries: ESM and CommonJS, declarations, no source maps, and dependencies left external.

[`defineLibraryConfig`](./src/define-library-config/define-library-config.md) is the only export. The parameter list is in [FUNCTIONS.md](./FUNCTIONS.md).

With `"type": "module"`, the build writes `dist/index.js` and `dist/index.d.ts` for `import`, and `dist/index.cjs` and `dist/index.d.cts` for `require`. Callers declare their own export map, including the `@sgx4u/source` condition.

This package's export map lists `@sgx4u/source` before `import`, pointing at `src/index.ts`. TypeScript uses that condition when `customConditions` includes `@sgx4u/source`, which `@sgx4u/tsconfig/base.json` sets. Other resolvers load `dist`. `types` stays under `import`, after `@sgx4u/source`, so the source condition stays reachable.

`tsdown` is a peer dependency at `^0.23.0`. This preset is a workspace dev dependency. It is not published.

## Usage

```ts
import { defineLibraryConfig } from "@sgx4u/tsdown-config";

export default defineLibraryConfig();
```

Universal packages use that call. The preset sets `platform` to `"neutral"`, a platform-agnostic target. Node packages pass `{ platform: "node" }`.

```ts
import { defineLibraryConfig } from "@sgx4u/tsdown-config";

export default defineLibraryConfig({
    platform: "node",
});
```

tsdown builds the CommonJS format with the `node` platform either way.

## API

```ts
function defineLibraryConfig(options?: UserConfig): UserConfig;
```

`options` defaults to an empty object, which keeps every preset field.

| Preset field     | Value                  |
| ---------------- | ---------------------- |
| `entry`          | `["src/index.ts"]`     |
| `format`         | `["esm", "cjs"]`       |
| `dts`            | `{ sourcemap: false }` |
| `sourcemap`      | `false`                |
| `clean`          | `true`                 |
| `platform`       | `"neutral"`            |
| `fixedExtension` | `false`                |

No source map is written, for the JavaScript or the declarations. `dts.sourcemap` is set as well as `sourcemap`, because a declaration map makes tsdown write the ESM source maps too, and `@sgx4u/tsconfig` turns `declarationMap` on. `scripts/check-pack.mjs` fails a tarball that holds a `.map` file.

The preset leaves `deps` unset, so tsdown keeps `dependencies`, `peerDependencies`, and `optionalDependencies` external. Each field in `options` replaces that preset field as a whole.
