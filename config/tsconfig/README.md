# @sgx4u/tsconfig

Shared TypeScript presets for `@sgx4u` packages. This preset is a workspace dev dependency. It is not published.

## Usage

```json
{
    "extends": "@sgx4u/tsconfig/library.json",
    "compilerOptions": {
        "outDir": "dist",
        "noEmit": true
    },
    "include": ["src/**/*.ts", "*.config.ts"]
}
```

## API

| Export                         | Use                                                                                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@sgx4u/tsconfig/base.json`    | Strict ESM baseline: `ES2022`, `NodeNext`, `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `types` set to `[]`.                             |
| `@sgx4u/tsconfig/library.json` | Extends `base.json` for every published library. Adds `declaration`, `declarationMap`, `sourceMap`, `isolatedDeclarations`, `exactOptionalPropertyTypes`. |
| `@sgx4u/tsconfig/node.json`    | Extends `base.json` and sets `types` to `["node"]`. Add `@types/node` in the package that extends it.                                                     |

`customConditions` includes `@sgx4u/source`, so workspace builds can resolve TypeScript source.
