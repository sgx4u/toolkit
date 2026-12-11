# `createBoolean`

Returns every boolean function with `config` bound in as the defaults.

## Import

```ts
import { createBoolean } from "@sgx4u/boolean";
```

## Signature

```ts
function createBoolean<Config extends BooleanConfigType = BooleanConfigType>(
    config?: Config,
): BooleanInstanceType<Config>;
```

## Parameters

`config` may be omitted. A value on a single call replaces the stored one. Two instances do not share arrays or option objects. Nothing is written to module state or `globalThis`. The package functions keep their own defaults. `createBoolean` is not copied onto the instance. Validation runs at creation.

### `locale`

- **Type:** `string`
- **Required:** no
- **Default:** `"en"`
- **Meaning:** Default locale for parsing, formatting, and `getBooleanWords`.

### `truthyWords`

- **Type:** `readonly string[]`
- **Required:** no
- **Default:** `[]`
- **Meaning:** Default extra words that parse as `true`. The array is copied at creation.

### `falsyWords`

- **Type:** `readonly string[]`
- **Required:** no
- **Default:** `[]`
- **Meaning:** Default extra words that parse as `false`. The array is copied at creation.

### `wordListMode`

- **Type:** `"extend" | "replace"`
- **Required:** no
- **Default:** `"extend"`
- **Meaning:** Whether the custom lists add to the built-in vocabulary or replace it.

### `caseSensitive`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Default for word matching. `true` keeps characters as written.

### `trim`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Default for removing surrounding whitespace before a string is matched.

### `lenient`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Default for accepting one neighboring-key typo of English `yes` or `no`.

### `fallback`

- **Type:** `boolean`
- **Required:** no
- **Default:** omitted. `parseBoolean` returns `undefined`.
- **Meaning:** Boolean returned when a parse does not recognize its value. When this field is set, `instance.parseBoolean(value)` is typed as `boolean`.

### `formatStyle`

- **Type:** `BooleanFormatStyleType`
- **Required:** no
- **Default:** `"true-false"`
- **Meaning:** Default `formatBoolean` style. A call can still pass `style`.

### `formatCapitalization`

- **Type:** `BooleanCapitalizationType`
- **Required:** no
- **Default:** `"lower"`
- **Meaning:** Default `formatBoolean` capitalization. A call can still pass `capitalization`.

A field set to `undefined` on one call is treated as omitted, so the stored default stays. `isParseableBoolean` does not use `fallback`. Logic functions and predicate combinators are present and ignore the config.

## Examples

```ts
const french = createBoolean({
    locale: "fr",
    formatStyle: "yes-no",
    formatCapitalization: "sentence",
});

french.parseBoolean("oui");
// true

french.formatBoolean({ value: true });
// "Oui"

parseBoolean("oui");
// undefined
```

## Edge cases

`createBoolean` throws `RangeError` at creation when a word in `truthyWords` or `falsyWords` is already on the other side after trim and case-folding, such as `{ truthyWords: ["no"] }`. The message names that list and the word. It throws `TypeError` at creation when `config` is not an object, including `null`, or when an option has the wrong type, such as `{ lenient: "yes" }`. Two instances with different locales do not see each other's words. A later `createBoolean(...)` does not change an existing instance or the root `parseBoolean`.

## Related

- [`parseBoolean`](../parse-boolean/parse-boolean.md) is the same parser with no stored defaults.
- [`formatBoolean`](../format-boolean/format-boolean.md) is the same formatter with no stored defaults.
