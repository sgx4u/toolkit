# `isParseableBoolean`

Reports whether `parseBoolean` would return a boolean for the same value, ignoring `fallback`.

## Import

```ts
import { isParseableBoolean } from "@sgx4u/boolean";
```

## Signature

```ts
function isParseableBoolean(value: unknown): boolean;
function isParseableBoolean(input: IsParseableBooleanInputType): boolean;
```

## Parameters

Pass the value alone, or one object that owns `value`. There is no `(value, options)` form. The options match `parseBoolean` except `fallback`.

### `value`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** The candidate token. A recognized token returns `true`. An unrecognized value returns `false`, never `undefined`.

### `locale`

- **Type:** `string`
- **Required:** no
- **Default:** omitted. English tokens still apply in `"extend"` mode.
- **Meaning:** A BCP 47 tag whose language subtag selects yes/no words. An unknown or structurally invalid tag adds no words and does not throw.

### `truthyWords`

- **Type:** `readonly string[]`
- **Required:** no
- **Default:** omitted.
- **Meaning:** Extra words that count as recognized `true` tokens, or the only truthy words when `wordListMode` is `"replace"`.

### `falsyWords`

- **Type:** `readonly string[]`
- **Required:** no
- **Default:** omitted.
- **Meaning:** Extra words that count as recognized `false` tokens, or the only falsy words when `wordListMode` is `"replace"`.

### `wordListMode`

- **Type:** `"extend" | "replace"`
- **Required:** no
- **Default:** `"extend"`
- **Meaning:** `"extend"` adds custom words to the built-in vocabulary. `"replace"` uses only the custom lists. Primitive booleans and `0` / `1` stay recognized in both modes.

### `caseSensitive`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, word matching keeps the characters as written.

### `trim`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** When `true`, surrounding whitespace is removed before a string is matched.

### `lenient`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, English `yes` or `no` with one neighboring-key typo is recognized after the strict lists miss.

`fallback` is not an option. If a caller puts it on the object, it is checked and then ignored, so an unrecognized value still returns `false`.

## Examples

```ts
isParseableBoolean(" YES ");
// true

isParseableBoolean("maybe");
// false

isParseableBoolean({ value: "oui", locale: "fr" });
// true
```

## Edge cases

`true`, `false`, `0`, `1`, and `-0` return `true`. `"maybe"`, `2`, `""`, `null`, and `new Boolean(true)` return `false`. `isParseableBoolean` throws `TypeError` when an option has the wrong type, such as `lenient: 1`. It throws `RangeError` when a word in `truthyWords` or `falsyWords` is already on the other side after trim and case-folding, and the message names that list and the word. The value under test never causes a throw.

## Related

- [`parseBoolean`](../parse-boolean/parse-boolean.md) returns the boolean itself, or `fallback` when one was given.
- [`isBoolean`](../is-boolean/is-boolean.md) reports only a primitive boolean, not a token such as `"yes"`.
