# @sgx4u/tsdown-config

tsdown preset for published `@sgx4u` libraries: ESM and CommonJS, declarations, no source maps, and dependencies left external.

[`defineLibraryConfig`](./src/define-library-config/define-library-config.ts) is the only export; its JSDoc lists the preset fields and what `options` replaces. It is listed in [FUNCTIONS.md](./FUNCTIONS.md).

With `"type": "module"`, the build writes `dist/index.js` and `dist/index.d.ts` for `import`, and `dist/index.cjs` and `dist/index.d.cts` for `require`. The library declares its own export map, including the `@sgx4u/source` condition, which points at `src/index.ts` and is resolved only inside this workspace (`@sgx4u/tsconfig/base.json` sets `customConditions`). Other resolvers load `dist`.

`tsdown` is a peer dependency at `^0.23.0`. This preset is a workspace dev dependency. It is not published.

## Usage

```ts
import { defineLibraryConfig } from "@sgx4u/tsdown-config";

export default defineLibraryConfig();
```

Universal packages use that call. The preset sets `platform` to `"neutral"`. Node packages pass `{ platform: "node" }`:

```ts
export default defineLibraryConfig({
    platform: "node",
});
```

tsdown builds the CommonJS format with the `node` platform either way.

No source map is written, for the JavaScript or the declarations: `dts.sourcemap` is set as well as `sourcemap`, because `@sgx4u/tsconfig` turns `declarationMap` on and tsdown would then write the ESM source maps too. `scripts/check-pack.mjs` fails a tarball that holds a `.map` file.
