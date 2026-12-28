<div align="center">
<h1 align="center">⚙️ @sgx4u/object ⚙️</h1>

<h3 align="center">Reads, writes, merges, compares and reshapes plain objects by key or by path, without changing them.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/object` is 50 functions for plain objects: choose and reshape keys, read and write nested data by path, and compare, copy, diff and clean values. Every function is a named export of one entry point, so a bundler keeps only the ones you import. It has no dependencies.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/object       # pnpm
npm install @sgx4u/object    # npm
yarn add @sgx4u/object       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { diffObjects, getPath, maskValues, pick, setPath } from "@sgx4u/object";

const user = { id: 1, name: "Ann", auth: { token: "abc" } };

pick({ object: user, keys: ["id", "name"] });
// { id: 1, name: "Ann" }

getPath({ object: user, path: "auth.token" });
// "abc"

setPath({ object: user, path: "tags[0]", value: "new-user" });
// { id: 1, name: "Ann", auth: { token: "abc" }, tags: ["new-user"] }

maskValues({ object: user, keys: ["token"] });
// { id: 1, name: "Ann", auth: { token: "***" } }

diffObjects({ first: { a: 1 }, second: { a: 2 } });
// [{ path: ["a"], kind: "changed", before: 1, after: 2 }]
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Nothing is mutated, and nothing throws.** No function changes its input; `freezeDeep` is the one that acts on the value you pass, by freezing it. An error your own callback throws reaches you.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time. The condition of `matchesCondition` is data, so it is checked, and one that is not valid gives `undefined`.
- **Class instances.** A function that copies or searches an object reads a class instance given whole by its own properties, so the result is a plain object without methods; `maskValues` does this at every level. The path writers, such as `setPath` and `unsetPath`, give an instance back unchanged. `cloneDeep`, `freezeDeep` and `sanitizeObject` leave it as it is, and `isEqual` and `diffObjects` take it as equal only to itself. An instance of a class that extends a built-in, such as `Map` or `Date`, is copied and compared like the built-in.
- **Data with loops.** A function that walks nested data enters an object that is part of a loop, or on a way longer than 500 levels, only once, so records that link to each other are handled quickly. One that gives paths, such as `walkObject` or `diffObjects`, enters it at its shortest path, unless a shared object on that path is met earlier. An object held by two keys without a loop is read at both places; a function that copies may give both the same copy. `walkObject`, `findPath`, `findValue`, `flattenObject` and `mapValuesDeep` go down every path, as `JSON.stringify` does, so a graph whose objects share others at many levels can take them very long. `diffObjects` does the same below a pair of objects that differ.
- **Getters.** A getter of a plain object is read like any other property, and more than once by a function that walks nested data, so it has to give the same object each time. `maskValues` reads it once.
- **Arrays read by key.** `pick`, `omit`, `pickBy`, `omitBy` without `deep`, `splitObject`, `renameKeys`, `mapValues`, `evolve` and `defaults` give a plain object keyed by index for an array, and their types say so.
- **Symbol keys.** Functions work on string keys and array indexes. Comparing, diffing and path functions ignore symbol keys, and a copy leaves them out, except that `pick` and `splitObject` copy one you list, and the path writers and `omitPaths` keep them.
- **One path form.** A path is text, such as `"a.b[0].c"`, or a list of segments, such as `["a", "b", 0, "c"]`. `a.b.0` reads an array item too, but creates an object where nothing is there yet. Use the list for a key that is empty or holds `.`, `[` or `]`.
- **No prototype writes.** A path, a merge, `unflattenObject` and `zipObject` skip a `__proto__` key and write own properties only.
- **Limits.** Nested data is followed to 500 levels, except by `freezeDeep`, `getPath` and `hasPath`, which have no limit. A path write never makes an array longer than 100001 items. Items that exist can be changed or removed at any index. Each link of a chain counts as a level, so a long linked list can pass the limit. The levels of an object are counted along the shortest way to it, so every record of a list is reached even when the records also link into a long chain. `isEqual` and `isMatch` count them along the way they compare, and give `false` past the limit.
- **Argument shape.** A function with one value takes it bare. Every other function takes one flat object.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/FUNCTIONS.md) lists all 50 in one table; `pnpm functions` writes it and these lines.

<h3 id="keys">Keys</h3>

Choose, rename, convert and merge the keys of an object.

- [`pick`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/pick/pick.ts) — Copies the listed keys of an object into another object.
- [`pickBy`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/pick-by/pick-by.ts) — Copies the entries of an object that the predicate accepts.
- [`omit`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/omit/omit.ts) — Copies an object without the listed keys.
- [`omitBy`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/omit-by/omit-by.ts) — Copies an object without the entries that the predicate accepts.
- [`splitObject`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/split-object/split-object.ts) — Splits an object into the listed keys and the rest.
- [`renameKeys`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/rename-keys/rename-keys.ts) — Copies an object with some of its keys renamed.
- [`convertKeys`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/convert-keys/convert-keys.ts) — Copies an object with every key passed through a function, for example to change its case.
- [`mapKeys`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/map-keys/map-keys.ts) — Copies an object with each key replaced by what the mapper returns.
- [`mapValues`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/map-values/map-values.ts) — Copies an object with each value replaced by what the mapper returns.
- [`mapValuesDeep`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/map-values-deep/map-values-deep.ts) — Copies an object or array with every nested value passed through a function.
- [`mapEntries`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/map-entries/map-entries.ts) — Builds an object from the key and value the mapper returns for each entry.
- [`invert`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/invert/invert.ts) — Swaps the keys and values of an object.
- [`invertBy`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/invert-by/invert-by.ts) — Lists the keys of an object under the value each one holds.
- [`sortKeys`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/sort-keys/sort-keys.ts) — Copies an object with its keys in ascending order.
- [`findKey`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/find-key/find-key.ts) — Returns the first key whose entry the predicate accepts.
- [`zipObject`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/zip-object/zip-object.ts) — Builds an object from a list of keys and a list of values.
- [`evolve`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/evolve/evolve.ts) — Copies an object, passing chosen values through their own function.
- [`defaults`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/defaults/defaults.ts) — Fills the missing and `undefined` keys of an object from another one, one level deep.
- [`defaultsDeep`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/defaults-deep/defaults-deep.ts) — Fills the missing and `undefined` values of an object from another one, at every level.
- [`mergeDeep`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/merge-deep/merge-deep.ts) — Merges objects into one, following nested plain objects.
- [`removeEmptyValues`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/remove-empty-values/remove-empty-values.ts) — Copies an object without the keys that hold `undefined`, `null`, `""`, `[]` or `{}`.

<h3 id="paths">Paths</h3>

Read, write and search nested data.

- [`getPath`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/get-path/get-path.ts) — Reads the value at a path.
- [`hasPath`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/has-path/has-path.ts) — Says whether a path exists, even when it holds `undefined`.
- [`setPath`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/set-path/set-path.ts) — Returns a copy of an object with a value written at a path.
- [`updatePath`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/update-path/update-path.ts) — Returns a copy of an object with the value at a path replaced by what a function returns.
- [`unsetPath`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/unset-path/unset-path.ts) — Returns a copy of an object without the value at a path.
- [`applyPathUpdates`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/apply-path-updates/apply-path-updates.ts) — Returns a copy of an object with several values written at their paths.
- [`pickPaths`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/pick-paths/pick-paths.ts) — Copies only the listed paths of an object, keeping their nesting.
- [`omitPaths`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/omit-paths/omit-paths.ts) — Copies an object without the listed paths.
- [`parseObjectPath`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/parse-object-path/parse-object-path.ts) — Splits a path such as `"a.b[0].c"` into its segments.
- [`formatObjectPath`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/format-object-path/format-object-path.ts) — Writes path segments as text, with numbers in brackets.
- [`flattenObject`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/flatten-object/flatten-object.ts) — Turns nested objects and arrays into one object keyed by path text.
- [`unflattenObject`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/unflatten-object/unflatten-object.ts) — Builds nested objects and arrays from an object keyed by path text.
- [`findPath`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/find-path/find-path.ts) — Returns the path of the first nested value the predicate accepts.
- [`findValue`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/find-value/find-value.ts) — Returns the first nested value the predicate accepts.
- [`walkObject`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/walk-object/walk-object.ts) — Calls a function for every value inside an object, however deeply it is nested.
- [`maskValues`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/mask-values/mask-values.ts) — Returns a copy of an object with the values at chosen keys or paths hidden, for logging.

<h3 id="compare-and-copy">Compare and copy</h3>

Compare, copy, freeze, diff and clean values.

- [`isEqual`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/is-equal/is-equal.ts) — Says whether two values hold the same data.
- [`isShallowEqual`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/is-shallow-equal/is-shallow-equal.ts) — Says whether two values are the same one level deep.
- [`isMatch`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/is-match/is-match.ts) — Says whether an object contains everything another one has.
- [`matchesCondition`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/matches-condition/matches-condition.ts) — Says whether an object meets a condition written as plain data, such as a saved rule or filter.
- [`isPlainObject`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/is-plain-object/is-plain-object.ts) — Says whether a value is a plain object: one written as `{}`, or made with `Object.create(null)`.
- [`isEmptyObject`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/is-empty-object/is-empty-object.ts) — Says whether a value is a plain object without any keys.
- [`cloneDeep`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/clone-deep/clone-deep.ts) — Copies a value and everything nested in it.
- [`freezeDeep`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/freeze-deep/freeze-deep.ts) — Freezes a plain object or array and every plain object and array inside it.
- [`hasCircularReference`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/has-circular-reference/has-circular-reference.ts) — Says whether a value contains itself.
- [`diffObjects`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/diff-objects/diff-objects.ts) — Lists what changes `first` into `second`.
- [`applyObjectPatch`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/apply-object-patch/apply-object-patch.ts) — Returns a copy of a value with a list of changes applied in order.
- [`revertObjectPatch`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/revert-object-patch/revert-object-patch.ts) — Returns a copy of a changed value with a list of changes undone.
- [`sanitizeObject`](https://github.com/sgx4u/toolkit/blob/release/object/v1/packages/object/src/sanitize-object/sanitize-object.ts) — Copies untrusted data, such as parsed JSON, without the keys that can reach a prototype.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
