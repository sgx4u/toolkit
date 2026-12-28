<div align="center">
<h1 align="center">⚙️ @sgx4u/types ⚙️</h1>

<h3 align="center">Utility types for objects, unions, JSON, arrays, strings and paths, with no runtime code.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/types` is 42 utility types that TypeScript projects write again and again. Every export is a type: an `import type` compiles away, and the package has no runtime code and no dependencies.

Every type is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add -D @sgx4u/types       # pnpm
npm install -D @sgx4u/types    # npm
yarn add -D @sgx4u/types       # yarn
```

Install it as a dependency instead when your own published types use it. The types are checked with TypeScript 6.0 in `strict` mode.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import type {
    Brand,
    CamelCaseKeys,
    DeepPartial,
    PathOf,
    PathValue,
    RequireAtLeastOne,
} from "@sgx4u/types";

type UserId = Brand<string, "UserId">;

type Settings = { server: { port: number; hosts: string[] } };

type Override = DeepPartial<Settings>;
// { server?: { port?: number; hosts?: string[] } }

type Path = PathOf<Settings>;
// "server" | "server.port" | "server.hosts" | `server.hosts[${number}]`

type Host = PathValue<Settings, "server.hosts[0]">;
// string | undefined

type Contact = RequireAtLeastOne<{ email?: string; phone?: string }>;

type User = CamelCaseKeys<{ user_id: UserId; created_at: Date }>;
// { userId: UserId; createdAt: Date }
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Types only.** Import with `import type`. There is nothing to call.
- **The well-known names.** A type has no `Type` ending, so it is `DeepPartial`, not `DeepPartialType`.
- **Unions stay apart.** A type that reshapes an object does it for each member of a union, so a discriminated union keeps its discriminant.
- **A required key rule reads each member.** `RequireAtLeastOne` and `RequireExactlyOne` without key names count the optional keys of each member, or all its keys when none is optional. Index signatures do not count.
- **Built-ins stay whole.** See [Built-ins](#built-ins).
- **An array with keys of its own is a special case.** `DeepPartial`, `DeepReadonly` and `Writable` read a `Brand<string[], "Sorted">` or an `Item[] & { total: number }` as an object, so its array methods, such as `push`, stay as they were. The path types see only its items and `length`.
- **Depth is limited.** The deep types and the key converters go 20 levels, `PathOf` 6 keys, and a case type reads a literal of fewer than 200 characters.
- **Write the return type of an exported function.** For a recursive type, write `DeepPartial<Tree>` yourself. An inferred one is written into your declaration files level by level, which can take megabytes or stop the build with an error.
- **A type trusts your types.** It cannot see what a value really holds at run time.

<br />

<h2 id="built-ins">🧊 Built-ins</h2>

A type that walks into an object leaves these as they are:

- Primitives, functions (a property typed `Function` too) and classes
- `Date`, `RegExp`, promises, `WeakMap`, `WeakSet`, `ArrayBuffer`, `DataView` and typed arrays
- `Map` and `Set`, though `DeepPartial` and `DeepReadonly` walk into their values
- `URL`, `URLSearchParams`, `Blob`, `File`, `CryptoKey`, `ImageData`, `WebSocket`, `FormData`, `Headers`, `Request`, `Response`, `AbortController`, `AbortSignal`, `ReadableStream`, `WritableStream`, `TransformStream`, `Event`, `EventTarget`, `XMLHttpRequest`, `XMLHttpRequestUpload`, `FileReader`, `EventSource`, `Worker`, `SharedWorker`, `ServiceWorker`, `BroadcastChannel`, `MessagePort`, `Window`, `MediaStream`, `MediaStreamTrack`, `Notification`, `IDBDatabase`, `IDBRequest`, `IDBOpenDBRequest`, `IDBTransaction`, `Node`, `SharedArrayBuffer`, `WeakRef`, `TextEncoder`, `TextDecoder` and `DOMException`, when your `lib` or installed types declare them. The DOM library is not needed
- The event classes, such as `CustomEvent`, `MessageEvent` and `MouseEvent`: every global named `…Event` that is an `Event`. An event class of your own that adds only what such a class has, such as `detail`, reads as that class. A plain object type with every field of a `CryptoKey` or an `ImageData` reads as that class too, since those two have no methods
- `Intl.Collator`, `DateTimeFormat`, `DisplayNames`, `ListFormat`, `Locale`, `NumberFormat`, `PluralRules`, `RelativeTimeFormat` and `Segmenter`
- The `Temporal` classes, such as `Temporal.PlainDate` and `Temporal.Instant`, when your `lib` or installed types declare them
- A value typed `Error` or `AggregateError`

A class that extends one of the classes from `URL` on and adds members of its own holds data: the types that walk an object walk it, and `PathOf` offers its paths. This covers your `class Store extends EventTarget`, and a browser class the list leaves out, such as `AudioContext`. A subclass of `Node` stays whole, members and all.

A class that extends a built-in listed before `URL`, such as `Map` or `Date`, is read as that built-in, so the members it adds are not seen. `DeepPartial` and `DeepReadonly` give a plain `Map` or `Set` for a subclass of one.

Errors need care, since a log record or an API error has the same shape as an `Error`:

- A plain object type with `name`, `message` and `stack` is data, and is walked like any object.
- Only a type identical to `Error` or `AggregateError` stays whole, such as `Error`, `TypeError` or a class that adds no member. `Jsonify` gives `{}` for it. This needs `lib` ES2022 or later; with an older one it is data too.
- An error class with members of its own is walked like any object. `Jsonify` types its `name` and `message`, which `JSON.stringify` leaves out.

<br />

<h2 id="functions">📘 Types</h2>

Every type links to its source file, where its JSDoc holds the description, an example and the edge cases.

<h3 id="objects">🔹 Objects</h3>

Reshape an object type.

- [`Simplify`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/simplify/simplify.type.ts) — Writes an object type as one flat object, so an editor hover shows its properties.
- [`Merge`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/merge/merge.type.ts) — The type of `{ ...first, ...second }`: two object types in one, the second winning.
- [`Writable`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/writable/writable.type.ts) — Removes `readonly` from the properties of an object, an array or a tuple.
- [`PartialBy`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/partial-by/partial-by.type.ts) — Makes the named keys optional.
- [`RequiredBy`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/required-by/required-by.type.ts) — Makes the named keys required.
- [`NonNullableBy`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/non-nullable-by/non-nullable-by.type.ts) — Makes the named keys required and removes `null` and `undefined` from them.
- [`StrictOmit`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/strict-omit/strict-omit.type.ts) — `Omit` that only accepts keys the type has, so a misspelt or renamed key is an error.
- [`DistributiveOmit`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/distributive-omit/distributive-omit.type.ts) — `Omit` applied to each member of a union, so a discriminated union keeps its members apart.
- [`DistributivePick`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/distributive-pick/distributive-pick.type.ts) — `Pick` applied to each member of a union.
- [`PickByValue`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/pick-by-value/pick-by-value.type.ts) — Keeps the properties whose value is assignable to a type.
- [`OmitByValue`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/omit-by-value/omit-by-value.type.ts) — Drops the properties whose value is assignable to a type.
- [`KeysOfType`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/keys-of-type/keys-of-type.type.ts) — The keys whose value is assignable to a type.
- [`ValueOf`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/value-of/value-of.type.ts) — The union of the value types of an object, or the item type of an array.
- [`Entries`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/entries/entries.type.ts) — The type of `Object.entries` for an object type: a list of `[key, value]` pairs.
- [`DeepPartial`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/deep-partial/deep-partial.type.ts) — Makes every nested property optional.
- [`DeepReadonly`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/deep-readonly/deep-readonly.type.ts) — Makes every nested property read-only.

<h3 id="one-of">🔹 Which keys may go together</h3>

Say which properties an object needs or forbids.

- [`RequireAtLeastOne`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/require-at-least-one/require-at-least-one.type.ts) — An object in which at least one of the named keys is present.
- [`RequireExactlyOne`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/require-exactly-one/require-exactly-one.type.ts) — An object in which exactly one of the named keys is present.
- [`RequireAllOrNone`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/require-all-or-none/require-all-or-none.type.ts) — An object in which the named keys are all present or all absent.
- [`ExclusiveUnion`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/exclusive-union/exclusive-union.type.ts) — A union in which an object may have the keys of one member only.

<h3 id="paths">🔹 Paths</h3>

Type a path into an object.

- [`PathOf`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/path-of/path-of.type.ts) — The paths that `getPath` of `@sgx4u/object` can read in an object, such as `"user.tags[0]"`.
- [`PathValue`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/path-value/path-value.type.ts) — The type `getPath` of `@sgx4u/object` reads at a path.

<h3 id="unions-and-checks">🔹 Unions and checks</h3>

Tag, widen and compare types.

- [`Brand`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/brand/brand.type.ts) — A base type with a tag, so two values of the same base type cannot be mixed up.
- [`LiteralUnion`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/literal-union/literal-union.type.ts) — A union of literals that still accepts any value of the base type, so an editor keeps offering the literals.
- [`UnionToIntersection`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/union-to-intersection/union-to-intersection.type.ts) — Turns a union into the intersection of its members.
- [`IsEqual`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/is-equal/is-equal.type.ts) — `true` when two types are identical, `false` otherwise.
- [`IsAny`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/is-any/is-any.type.ts) — `true` for `any`, `false` for every other type, `unknown` and `never` included.
- [`IsNever`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/is-never/is-never.type.ts) — `true` for `never`, `false` for every other type, `any` included.

<h3 id="json">🔹 JSON</h3>

Type JSON data.

- [`JsonValue`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/json-value/json-value.type.ts) — Any value JSON text can hold.
- [`JsonObject`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/json-object/json-object.type.ts) — A JSON object: text keys with JSON values.
- [`Jsonify`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/jsonify/jsonify.type.ts) — The type a value has after `JSON.parse(JSON.stringify(value))`.

<h3 id="arrays-functions">🔹 Arrays, functions and promises</h3>

Type lists, classes and callbacks.

- [`NonEmptyArray`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/non-empty-array/non-empty-array.type.ts) — An array with at least one item.
- [`TupleOf`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/tuple-of/tuple-of.type.ts) — A tuple of a fixed length.
- [`Last`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/last/last.type.ts) — The type of the last item of a tuple or an array.
- [`Awaitable`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/awaitable/awaitable.type.ts) — A value or a promise of it, for a callback that may be async.
- [`Constructor`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/constructor/constructor.type.ts) — A class that can be created with `new`.

<h3 id="case">🔹 Letter case</h3>

Write a literal, or the keys of an object, in another case.

- [`CamelCase`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/camel-case/camel-case.type.ts) — A string literal in camel case (`fooBar`), as `toCamelCase` of `@sgx4u/string` writes it with its default options.
- [`PascalCase`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/pascal-case/pascal-case.type.ts) — A string literal in Pascal case (`FooBar`), as `toPascalCase` of `@sgx4u/string` writes it with its default options.
- [`SnakeCase`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/snake-case/snake-case.type.ts) — A string literal in snake case (`foo_bar`), as `toSnakeCase` of `@sgx4u/string` writes it with its default options.
- [`KebabCase`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/kebab-case/kebab-case.type.ts) — A string literal in kebab case (`foo-bar`), as `toKebabCase` of `@sgx4u/string` writes it with its default options.
- [`CamelCaseKeys`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/camel-case-keys/camel-case-keys.type.ts) — An object type with its keys in camel case, at every level and inside arrays.
- [`SnakeCaseKeys`](https://github.com/sgx4u/toolkit/blob/release/types/v1/packages/types/src/snake-case-keys/snake-case-keys.type.ts) — An object type with its keys in snake case, at every level and inside arrays.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. The package is types only, so it adds nothing to what runs.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
