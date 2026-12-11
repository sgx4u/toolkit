# `parseBoolean`

Turns a recognized token into `true` or `false`.

## Import

```ts
import { parseBoolean } from "@sgx4u/boolean";
```

## Signature

```ts
function parseBoolean(value: unknown): boolean | undefined;
function parseBoolean(
    input: ParseBooleanInputType & { fallback: boolean },
): boolean;
function parseBoolean(input: ParseBooleanInputType): boolean | undefined;
```

## Parameters

Pass the value alone, or one object that owns `value`. There is no `(value, options)` form. An object is the options form only when it has an own `value` property. Any other object, including an array, is the value to parse.

### `value`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** The candidate token. Primitive booleans are returned as themselves. The numbers `0` and `1` are accepted, and `-0` is `false` because `-0 === 0`. Objects and arrays are not tokens.

### `locale`

- **Type:** `string`
- **Required:** no
- **Default:** omitted. English tokens still apply in `"extend"` mode.
- **Meaning:** A BCP 47 tag. The language subtag selects yes/no words. `hi-IN` uses `hi`. `no` uses the Norwegian Bokmål words stored as `nb`. An unknown language, or a structurally invalid tag such as `""` or `fr_FR`, adds no words and does not throw.

### `truthyWords`

- **Type:** `readonly string[]`
- **Required:** no
- **Default:** omitted.
- **Meaning:** Extra words that parse as `true`, or the only truthy words when `wordListMode` is `"replace"`.

### `falsyWords`

- **Type:** `readonly string[]`
- **Required:** no
- **Default:** omitted.
- **Meaning:** Extra words that parse as `false`, or the only falsy words when `wordListMode` is `"replace"`.

### `wordListMode`

- **Type:** `"extend" | "replace"`
- **Required:** no
- **Default:** `"extend"`
- **Meaning:** `"extend"` adds custom words to the English tokens and, when `locale` is set, that language's yes/no words. `"replace"` uses only the custom lists. Primitive `true` and `false`, and the numbers `0` and `1`, stay accepted in both modes.

### `caseSensitive`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, word matching keeps the characters as written. `"YES"` then misses the English token `yes`.

### `trim`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** When `true`, surrounding whitespace is removed before a string is matched.

### `lenient`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, English `yes` or `no` with exactly one character replaced by a QWERTY neighbor is accepted after the strict lists miss. The keys must share an edge or a corner. `yss` matches `yes`. `mo` matches `no`. `jes` does not match, because `j` is not next to `y`. An extra letter, a missing letter, or a swap does not match. Locale words, `true` / `false`, `on` / `off`, and custom words are not typo-matched.

### `fallback`

- **Type:** `boolean`
- **Required:** no
- **Default:** omitted. Unrecognized values return `undefined`.
- **Meaning:** The boolean returned when `value` is not recognized. When this field is set, the return type is `boolean`.

Default English tokens, after trim, canonical composition, and `toLowerCase()`:

A decomposed spelling matches the composed word, including Hangul jamo. Dotted capital `İ` matches `i`, so `DİSABLED` is `disabled`. Locale `el` also accepts `οχι`, because Greek uppercase drops the tonos from `όχι`.

| Meaning | Tokens                                                     |
| ------- | ---------------------------------------------------------- |
| `true`  | `true`, `t`, `yes`, `y`, `on`, `1`, `enable`, `enabled`    |
| `false` | `false`, `f`, `no`, `n`, `off`, `0`, `disable`, `disabled` |

The strings `"1.0"`, `"00"`, `"+1"`, and `"0x1"` are not tokens.

## Examples

```ts
parseBoolean(" YES ");
// true

parseBoolean(-0);
// false

parseBoolean({ value: "oui", locale: "fr" });
// true

parseBoolean({ value: "maybe", fallback: false });
// false

parseBoolean({ value: "yss", lenient: true });
// true
```

## Edge cases

`true` and `false` return that boolean. `0` and `-0` return `false`. `1` and `1.0` return `true`. `"maybe"`, `""`, `"2"`, `null`, and `new Boolean(true)` return `undefined` unless `fallback` is set. `"  yes  "` with `trim: false`, and `"YES"` with `caseSensitive: true`, return `undefined`. `parseBoolean` throws `TypeError` when an option has the wrong type, such as `lenient: 1` or `locale: 1`. It throws `RangeError` when a word in `truthyWords` or `falsyWords` is already on the other side after trim and case-folding, including `truthyWords: ["no"]` in `"extend"` mode, and `truthyWords: ["DISABLED"]` with `locale: "tr"`, because the English fold still reads it as `disabled`. The message names that list and the word as written. The input is not mutated.

## Related

- [`isParseableBoolean`](../is-parseable-boolean/is-parseable-boolean.md) reports whether this function would return a boolean, and it ignores `fallback`.
- [`formatBoolean`](../format-boolean/format-boolean.md) turns a boolean into a word. It does not parse strings.
- [`createBoolean`](../create-boolean/create-boolean.md) stores these options as defaults.
