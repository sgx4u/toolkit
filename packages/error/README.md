<div align="center">
<h1 align="center">⚙️ @sgx4u/error ⚙️</h1>

<h3 align="center">Turns any thrown value into an error, returns typed results, and writes errors as JSON.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/error` is 17 functions for failure: turn whatever was thrown into an `Error`, assert what the code expects, return a result instead of throwing, send an error over a network as JSON, and make error classes of your own. Every function is a named export of one entry point, so a bundler keeps only the ones you import. There are no dependencies.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/error       # pnpm
npm install @sgx4u/error    # npm
yarn add @sgx4u/error       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    attemptAsync,
    createErrorClass,
    getErrorMessage,
    serializeError,
} from "@sgx4u/error";

getErrorMessage({ error: { message: "Token expired" } });
// "Token expired"

const NotFoundError = createErrorClass<{ id: string }>({
    name: "NotFoundError",
    code: "NOT_FOUND",
});

const result = await attemptAsync({
    run: async () => {
        throw new NotFoundError("No such user", { details: { id: "7" } });
    },
    errorClasses: [NotFoundError],
});

if (!result.ok) serializeError(result.error);
// { name: "NotFoundError", message: "No such user",
//   code: "NOT_FOUND", details: { id: "7" } }
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Only the assertions and `unwrap` throw on purpose.** `invariant`, `assertNever`, `ensure` and `unwrap` throw, `attempt` and `attemptAsync` throw on what they were not asked to catch, and `serializeError` throws a `RangeError` for a `maximumDepth` it cannot use. Everything else answers for any value that JSON or ordinary code can give.
- **A result is a plain object.** `{ ok: true, value }` or `{ ok: false, error }`, so `if (result.ok)` narrows it. A failure that holds an `Error` does not survive JSON, which writes an `Error` as `{}`: send `serializeError(result.error)`.
- **Secret-looking keys are left out** by `serializeError` and `formatError`, and by every message written from an object. Messages and other texts are not scanned: an HTTP client error can carry the whole request as text. [`redactSecrets`](https://github.com/sgx4u/toolkit/tree/production/packages/security) of `@sgx4u/security` finds keys inside text.
- **No stack unless you ask.** A stack names files of the server.
- **Nothing is mutated.**

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/FUNCTIONS.md) lists all 17 in one table; `pnpm functions` writes it and these lines.

<h3 id="normalizing">Thrown values</h3>

Read whatever was thrown.

- [`toError`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/to-error/to-error.ts) — Turns any thrown value into an `Error`.
- [`getErrorMessage`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/get-error-message/get-error-message.ts) — Returns a readable message for any thrown value or error body of an API.
- [`isErrorWithCode`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/is-error-with-code/is-error-with-code.ts) — Tells whether a value is an error with a text or number `code`, such as `ENOENT` from Node or `23505` from a database.
- [`getErrorCauses`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/get-error-causes/get-error-causes.ts) — Lists an error and its chain of causes, the outer error first.
- [`findCause`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/find-cause/find-cause.ts) — Returns the first error in a cause chain that is of a class or passes a test, such as the database error under the error of an ORM.
- [`flattenAggregateError`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/flatten-aggregate-error/flatten-aggregate-error.ts) — Lists every error inside an `AggregateError`, also inside the ones nested in it, such as after `Promise.any` rejects.

<h3 id="assertions">Assertions</h3>

Stop where the code cannot go on, and narrow the type.

- [`invariant`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/invariant/invariant.ts) — Throws an `Error` with the message when a condition is not true, and narrows the type for the code after it when it is.
- [`ensure`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/ensure/ensure.ts) — Returns a value that is not `null` or `undefined`, and throws otherwise, so that a missing value can be refused inside an expression.
- [`assertNever`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/assert-never/assert-never.ts) — Throws on a value that should be impossible, so that a `switch` that misses a case does not compile.

<h3 id="results">Results</h3>

Return a failure instead of throwing it.

- [`attempt`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/attempt/attempt.ts) — Runs a function and returns what it gave, or what it threw, as a result instead of throwing.
- [`attemptAsync`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/attempt-async/attempt-async.ts) — Waits for a promise, or for an async function, and resolves with its value or its error as a result instead of rejecting.
- [`unwrap`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/unwrap/unwrap.ts) — Returns the value of a success, and throws the error of a failure.
- [`combineResults`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/combine-results/combine-results.ts) — Turns many results into one: all the values, or the errors of what failed.

<h3 id="serializing">Serializing</h3>

Send an error somewhere and read it again.

- [`serializeError`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/serialize-error/serialize-error.ts) — Writes an error as JSON-safe data, for a log, a queue or an answer, with its causes and aggregated errors.
- [`deserializeError`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/deserialize-error/deserialize-error.ts) — Rebuilds an `Error` from the data `serializeError` writes, such as after `JSON.parse`.
- [`formatError`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/format-error/format-error.ts) — Writes an error with its causes as lines of text, for a log or a terminal.

<h3 id="classes">Error classes</h3>

Errors of your own, with a code to check.

- [`createErrorClass`](https://github.com/sgx4u/toolkit/blob/release/error/v1/packages/error/src/create-error-class/create-error-class.ts) — Creates an error class with a fixed `name` and `code` and typed `details`.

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
