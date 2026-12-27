# Function reference

Every function `@sgx4u/object` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                         | What it does                                                                                     |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [`applyObjectPatch`](./src/apply-object-patch/apply-object-patch.ts)             | Returns a copy of a value with a list of changes applied in order.                               |
| [`applyPathUpdates`](./src/apply-path-updates/apply-path-updates.ts)             | Returns a copy of an object with several values written at their paths.                          |
| [`cloneDeep`](./src/clone-deep/clone-deep.ts)                                    | Copies a value and everything nested in it.                                                      |
| [`convertKeys`](./src/convert-keys/convert-keys.ts)                              | Copies an object with every key passed through a function, for example to change its case.       |
| [`defaults`](./src/defaults/defaults.ts)                                         | Fills the missing and `undefined` keys of an object from another one, one level deep.            |
| [`defaultsDeep`](./src/defaults-deep/defaults-deep.ts)                           | Fills the missing and `undefined` values of an object from another one, at every level.          |
| [`diffObjects`](./src/diff-objects/diff-objects.ts)                              | Lists what changes `first` into `second`.                                                        |
| [`evolve`](./src/evolve/evolve.ts)                                               | Copies an object, passing chosen values through their own function.                              |
| [`findKey`](./src/find-key/find-key.ts)                                          | Returns the first key whose entry the predicate accepts.                                         |
| [`findPath`](./src/find-path/find-path.ts)                                       | Returns the path of the first nested value the predicate accepts.                                |
| [`findValue`](./src/find-value/find-value.ts)                                    | Returns the first nested value the predicate accepts.                                            |
| [`flattenObject`](./src/flatten-object/flatten-object.ts)                        | Turns nested objects and arrays into one object keyed by path text.                              |
| [`formatObjectPath`](./src/format-object-path/format-object-path.ts)             | Writes path segments as text, with numbers in brackets.                                          |
| [`freezeDeep`](./src/freeze-deep/freeze-deep.ts)                                 | Freezes a plain object or array and every plain object and array inside it.                      |
| [`getPath`](./src/get-path/get-path.ts)                                          | Reads the value at a path.                                                                       |
| [`hasCircularReference`](./src/has-circular-reference/has-circular-reference.ts) | Says whether a value contains itself.                                                            |
| [`hasPath`](./src/has-path/has-path.ts)                                          | Says whether a path exists, even when it holds `undefined`.                                      |
| [`invert`](./src/invert/invert.ts)                                               | Swaps the keys and values of an object.                                                          |
| [`invertBy`](./src/invert-by/invert-by.ts)                                       | Lists the keys of an object under the value each one holds.                                      |
| [`isEmptyObject`](./src/is-empty-object/is-empty-object.ts)                      | Says whether a value is a plain object without any keys.                                         |
| [`isEqual`](./src/is-equal/is-equal.ts)                                          | Says whether two values hold the same data.                                                      |
| [`isMatch`](./src/is-match/is-match.ts)                                          | Says whether an object contains everything another one has.                                      |
| [`isPlainObject`](./src/is-plain-object/is-plain-object.ts)                      | Says whether a value is a plain object: one written as `{}`, or made with `Object.create(null)`. |
| [`isShallowEqual`](./src/is-shallow-equal/is-shallow-equal.ts)                   | Says whether two values are the same one level deep.                                             |
| [`mapEntries`](./src/map-entries/map-entries.ts)                                 | Builds an object from the key and value the mapper returns for each entry.                       |
| [`mapKeys`](./src/map-keys/map-keys.ts)                                          | Copies an object with each key replaced by what the mapper returns.                              |
| [`mapValues`](./src/map-values/map-values.ts)                                    | Copies an object with each value replaced by what the mapper returns.                            |
| [`mapValuesDeep`](./src/map-values-deep/map-values-deep.ts)                      | Copies an object or array with every nested value passed through a function.                     |
| [`maskValues`](./src/mask-values/mask-values.ts)                                 | Returns a copy of an object with the values at chosen keys or paths hidden, for logging.         |
| [`matchesCondition`](./src/matches-condition/matches-condition.ts)               | Says whether an object meets a condition written as plain data, such as a saved rule or filter.  |
| [`mergeDeep`](./src/merge-deep/merge-deep.ts)                                    | Merges objects into one, following nested plain objects.                                         |
| [`omit`](./src/omit/omit.ts)                                                     | Copies an object without the listed keys.                                                        |
| [`omitBy`](./src/omit-by/omit-by.ts)                                             | Copies an object without the entries that the predicate accepts.                                 |
| [`omitPaths`](./src/omit-paths/omit-paths.ts)                                    | Copies an object without the listed paths.                                                       |
| [`parseObjectPath`](./src/parse-object-path/parse-object-path.ts)                | Splits a path such as `"a.b[0].c"` into its segments.                                            |
| [`pick`](./src/pick/pick.ts)                                                     | Copies the listed keys of an object into another object.                                         |
| [`pickBy`](./src/pick-by/pick-by.ts)                                             | Copies the entries of an object that the predicate accepts.                                      |
| [`pickPaths`](./src/pick-paths/pick-paths.ts)                                    | Copies only the listed paths of an object, keeping their nesting.                                |
| [`removeEmptyValues`](./src/remove-empty-values/remove-empty-values.ts)          | Copies an object without the keys that hold `undefined`, `null`, `""`, `[]` or `{}`.             |
| [`renameKeys`](./src/rename-keys/rename-keys.ts)                                 | Copies an object with some of its keys renamed.                                                  |
| [`revertObjectPatch`](./src/revert-object-patch/revert-object-patch.ts)          | Returns a copy of a changed value with a list of changes undone.                                 |
| [`sanitizeObject`](./src/sanitize-object/sanitize-object.ts)                     | Copies untrusted data, such as parsed JSON, without the keys that can reach a prototype.         |
| [`setPath`](./src/set-path/set-path.ts)                                          | Returns a copy of an object with a value written at a path.                                      |
| [`sortKeys`](./src/sort-keys/sort-keys.ts)                                       | Copies an object with its keys in ascending order.                                               |
| [`splitObject`](./src/split-object/split-object.ts)                              | Splits an object into the listed keys and the rest.                                              |
| [`unflattenObject`](./src/unflatten-object/unflatten-object.ts)                  | Builds nested objects and arrays from an object keyed by path text.                              |
| [`unsetPath`](./src/unset-path/unset-path.ts)                                    | Returns a copy of an object without the value at a path.                                         |
| [`updatePath`](./src/update-path/update-path.ts)                                 | Returns a copy of an object with the value at a path replaced by what a function returns.        |
| [`walkObject`](./src/walk-object/walk-object.ts)                                 | Calls a function for every value inside an object, however deeply it is nested.                  |
| [`zipObject`](./src/zip-object/zip-object.ts)                                    | Builds an object from a list of keys and a list of values.                                       |
