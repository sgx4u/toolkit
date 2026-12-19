# Function reference

Every function `@sgx4u/boolean` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                   | What it does                                                                           |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [`allPass`](./src/all-pass/all-pass.ts)                                    | Combines predicates into one that is `true` when every predicate is `true`.            |
| [`anyPass`](./src/any-pass/any-pass.ts)                                    | Combines predicates into one that is `true` when at least one predicate is `true`.     |
| [`areEqual`](./src/are-equal/are-equal.ts)                                 | Reports whether every item of `values` is the same boolean, all `true` or all `false`. |
| [`countTrue`](./src/count-true/count-true.ts)                              | Counts the items of `values` that are `true`.                                          |
| [`exactlyOne`](./src/exactly-one/exactly-one.ts)                           | Reports whether exactly one item of `values` is `true`.                                |
| [`exactlyOnePass`](./src/exactly-one-pass/exactly-one-pass.ts)             | Combines predicates into one that is `true` when exactly one predicate is `true`.      |
| [`formatBoolean`](./src/format-boolean/format-boolean.ts)                  | Writes a boolean as a word such as `"true"`, `"no"` or `"ON"`.                         |
| [`getBooleanWords`](./src/get-boolean-words/get-boolean-words.ts)          | Lists the words `parseBoolean` reads as `true` and as `false`.                         |
| [`isMajorityTrue`](./src/is-majority-true/is-majority-true.ts)             | Reports whether more items of `values` are `true` than `false`.                        |
| [`listBooleanLocales`](./src/list-boolean-locales/list-boolean-locales.ts) | Lists the language codes that have yes and no words.                                   |
| [`nonePass`](./src/none-pass/none-pass.ts)                                 | Combines predicates into one that is `true` when no predicate is `true`.               |
| [`parseBoolean`](./src/parse-boolean/parse-boolean.ts)                     | Reads a boolean from a boolean, a `1` or `0`, or a yes or no word.                     |
