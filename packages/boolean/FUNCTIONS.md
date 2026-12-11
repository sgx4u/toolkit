# Function reference

Every export of `@sgx4u/boolean`. Each function name links to its guide.

A function that takes one value takes it directly. A function that takes several named values takes one flat object. `parseBoolean` and `isParseableBoolean` accept either the value or one object that owns `value`.

## Checks and parsing

| Function                                                                   | Parameters                                                                                                                                                                                                                                                    | Returns                | Description                                                                                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------- |
| [`isBoolean`](./src/is-boolean/is-boolean.md)                              | `value: unknown`                                                                                                                                                                                                                                              | `value is boolean`     | Reports whether `value` is a primitive boolean.                                                |
| [`isTruthy`](./src/is-truthy/is-truthy.md)                                 | `value: unknown`                                                                                                                                                                                                                                              | `boolean`              | Reports whether `value` is truthy under JavaScript `ToBoolean`.                                |
| [`isFalsy`](./src/is-falsy/is-falsy.md)                                    | `value: unknown`                                                                                                                                                                                                                                              | `boolean`              | Reports whether `value` is falsy under JavaScript `ToBoolean`.                                 |
| [`isParseableBoolean`](./src/is-parseable-boolean/is-parseable-boolean.md) | `value: unknown`                                                                                                                                                                                                                                              | `boolean`              | Reports whether `parseBoolean` would return a boolean for the same value, ignoring `fallback`. |
| [`isParseableBoolean`](./src/is-parseable-boolean/is-parseable-boolean.md) | `{ value: unknown, locale?: string, truthyWords?: readonly string[], falsyWords?: readonly string[], wordListMode?: "extend" \| "replace" = "extend", caseSensitive?: boolean = false, trim?: boolean = true, lenient?: boolean = false }`                    | `boolean`              | Reports whether `parseBoolean` would return a boolean for the same value, ignoring `fallback`. |
| [`parseBoolean`](./src/parse-boolean/parse-boolean.md)                     | `value: unknown`                                                                                                                                                                                                                                              | `boolean \| undefined` | Turns a recognized token into `true` or `false`.                                               |
| [`parseBoolean`](./src/parse-boolean/parse-boolean.md)                     | `{ value: unknown, locale?: string, truthyWords?: readonly string[], falsyWords?: readonly string[], wordListMode?: "extend" \| "replace" = "extend", caseSensitive?: boolean = false, trim?: boolean = true, lenient?: boolean = false, fallback: boolean }` | `boolean`              | Turns a recognized token into `true` or `false`.                                               |
| [`parseBoolean`](./src/parse-boolean/parse-boolean.md)                     | `{ value: unknown, locale?: string, truthyWords?: readonly string[], falsyWords?: readonly string[], wordListMode?: "extend" \| "replace" = "extend", caseSensitive?: boolean = false, trim?: boolean = true, lenient?: boolean = false }`                    | `boolean \| undefined` | Turns a recognized token into `true` or `false`.                                               |
| [`getBooleanWords`](./src/get-boolean-words/get-boolean-words.md)          | `{ locale?: string = "en", category?: "truthy" \| "falsy" \| "all" = "all" }` or no argument                                                                                                                                                                  | `BooleanWordsType`     | Returns a new copy of the built-in boolean vocabulary.                                         |
| [`listBooleanLocales`](./src/list-boolean-locales/list-boolean-locales.md) | none                                                                                                                                                                                                                                                          | `string[]`             | Lists the language subtags that have yes/no words.                                             |

## Formatting

| Function                                                  | Parameters                                                                                                                                        | Returns               | Description                            |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | -------------------------------------- |
| [`formatBoolean`](./src/format-boolean/format-boolean.md) | `{ value: unknown, style?: BooleanFormatStyleType = "true-false", locale?: string = "en", capitalization?: BooleanCapitalizationType = "lower" }` | `string \| undefined` | Turns a primitive boolean into a word. |

`BooleanFormatStyleType` is `"true-false" | "yes-no" | "on-off" | "enabled-disabled" | "y-n" | "t-f" | "1-0"`.

`BooleanCapitalizationType` is `"lower" | "sentence" | "upper"`.

## Logic

| Function                                                       | Parameters                                     | Returns                | Description                                                                                |
| -------------------------------------------------------------- | ---------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------ |
| [`not`](./src/not/not.md)                                      | `value: unknown`                               | `boolean \| undefined` | Negates a primitive boolean, with the same result as `toggle`.                             |
| [`toggle`](./src/toggle/toggle.md)                             | `value: unknown`                               | `boolean \| undefined` | Flips a primitive boolean, with the same result as `not`.                                  |
| [`all`](./src/all/all.md)                                      | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports whether every entry is `true`, and an empty list is `true`.                        |
| [`any`](./src/any/any.md)                                      | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports whether any entry is `true`, and an empty list is `false`.                         |
| [`none`](./src/none/none.md)                                   | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports whether no entry is `true`, and an empty list is `true`.                           |
| [`nand`](./src/nand/nand.md)                                   | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports the negation of `all`, and an empty list is `false`.                               |
| [`nor`](./src/nor/nor.md)                                      | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports the negation of `any`, and an empty list is `true`.                                |
| [`xor`](./src/xor/xor.md)                                      | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports whether an odd number of entries are `true`, and an empty list is `false`.         |
| [`xnor`](./src/xnor/xnor.md)                                   | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports whether an even number of entries are `true`, and an empty list is `true`.         |
| [`implies`](./src/implies/implies.md)                          | `{ antecedent: unknown, consequent: unknown }` | `boolean \| undefined` | Reports whether `antecedent` implies `consequent`.                                         |
| [`exactlyOne`](./src/exactly-one/exactly-one.md)               | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports whether precisely one entry is `true`, and an empty list is `false`.               |
| [`areEqual`](./src/are-equal/are-equal.md)                     | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports whether every entry is the same boolean, and an empty list is `true`.              |
| [`countTrue`](./src/count-true/count-true.md)                  | `values: readonly unknown[]`                   | `number \| undefined`  | Counts entries that are `true`, and an empty list is `0`.                                  |
| [`isMajorityTrue`](./src/is-majority-true/is-majority-true.md) | `values: readonly unknown[]`                   | `boolean \| undefined` | Reports whether `true` strictly outnumbers `false`, and a tie or an empty list is `false`. |

A non-boolean entry makes a logic function return `undefined`. A non-array `values` throws `TypeError`.

## Predicates

`PredicateType<Value>` is `(value: Value) => boolean`.

| Function                                                       | Parameters                                                               | Returns                | Description                                                                                             |
| -------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------- |
| [`allPass`](./src/all-pass/all-pass.md)                        | `predicates: readonly PredicateType<Value>[]`                            | `PredicateType<Value>` | Returns a predicate that is true when every predicate is true, and an empty list is always true.        |
| [`anyPass`](./src/any-pass/any-pass.md)                        | `predicates: readonly PredicateType<Value>[]`                            | `PredicateType<Value>` | Returns a predicate that is true when any predicate is true, and an empty list is always false.         |
| [`nonePass`](./src/none-pass/none-pass.md)                     | `predicates: readonly PredicateType<Value>[]`                            | `PredicateType<Value>` | Returns a predicate that is true when no predicate is true, and an empty list is always true.           |
| [`negate`](./src/negate/negate.md)                             | `predicate: PredicateType<Value>`                                        | `PredicateType<Value>` | Returns a predicate that negates `predicate`.                                                           |
| [`exactlyOnePass`](./src/exactly-one-pass/exactly-one-pass.md) | `predicates: readonly PredicateType<Value>[]`                            | `PredicateType<Value>` | Returns a predicate that is true when exactly one predicate is true, and an empty list is always false. |
| [`impliesPass`](./src/implies-pass/implies-pass.md)            | `{ antecedent: PredicateType<Value>, consequent: PredicateType<Value> }` | `PredicateType<Value>` | Returns a predicate for `!antecedent(value) \|\| consequent(value)`.                                    |

A non-function entry throws `TypeError` when the combinator is built.

## [`createBoolean`](./src/create-boolean/create-boolean.md)

```ts
function createBoolean(
    config?: BooleanConfigType,
): BooleanInstanceType<BooleanConfigType>;
```

### `locale`

- **Type:** `string`
- **Default:** `"en"`

### `truthyWords`

- **Type:** `readonly string[]`
- **Default:** `[]`

### `falsyWords`

- **Type:** `readonly string[]`
- **Default:** `[]`

### `wordListMode`

- **Type:** `"extend" | "replace"`
- **Default:** `"extend"`

### `caseSensitive`

- **Type:** `boolean`
- **Default:** `false`

### `trim`

- **Type:** `boolean`
- **Default:** `true`

### `lenient`

- **Type:** `boolean`
- **Default:** `false`

### `fallback`

- **Type:** `boolean`
- **Default:** omitted. `parseBoolean` returns `undefined`

### `formatStyle`

- **Type:** `BooleanFormatStyleType`
- **Default:** `"true-false"`

### `formatCapitalization`

- **Type:** `BooleanCapitalizationType`
- **Default:** `"lower"`

A config that sets `fallback` types `instance.parseBoolean(value)` as `boolean`. A call can still set its own `fallback`.

### Instance API

`BooleanInstanceType` has the same functions except `createBoolean`.

| Method                                                                                                                             | Bound defaults                                                                                        | Per-call override                       |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `parseBoolean`                                                                                                                     | `locale`, `truthyWords`, `falsyWords`, `wordListMode`, `caseSensitive`, `trim`, `lenient`, `fallback` | Any of those fields                     |
| `isParseableBoolean`                                                                                                               | The same parse fields except `fallback`                                                               | Any parse field. `fallback` is not used |
| `formatBoolean`                                                                                                                    | `locale`, `formatStyle` as `style`, `formatCapitalization` as `capitalization`                        | `locale`, `style`, `capitalization`     |
| `getBooleanWords`                                                                                                                  | `locale`                                                                                              | `locale`, `category`                    |
| `isBoolean`, `isTruthy`, `isFalsy`, `listBooleanLocales`, `not`, `toggle`, the list logic functions, and the predicate combinators | none                                                                                                  | none. They are the package functions    |

Word arrays are copied at creation. Two instances do not share them. The package `parseBoolean` is not affected by any instance.
