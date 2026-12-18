# @sgx4u/prettier-config

Shared Prettier options: semicolons, double quotes, trailing commas, 80 columns, and a four-space indent matching `.editorconfig`. The other options equal Prettier 3 defaults and are written out so a later default keeps the same format.

`prettier` is a peer dependency at `^3.0.0`. This preset is a workspace dev dependency. It is not published.

## Usage

```json
{
    "prettier": "@sgx4u/prettier-config"
}
```

The default export is the options object: `semi: true`, `singleQuote: false`, `trailingComma: "all"`, `printWidth: 80`, `arrowParens: "always"`, `tabWidth: 4`.
