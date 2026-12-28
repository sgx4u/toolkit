<div align="center">
<h1 align="center">🪵 @sgx4u/logger 🪵</h1>

<h3 align="center">Structured logging: JSON lines or readable text with levels, fields for each request, whole errors and hidden secrets.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/logger/v1/packages/logger/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/logger` makes a logger that writes one line for each event, with a time, a level, a message and named values. Lines are JSON for a log service, or text for a person. Secrets are hidden before a line is written. Every function is a named export of one entry point.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/logger       # pnpm
npm install @sgx4u/logger    # npm
yarn add @sgx4u/logger       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { createLogger } from "@sgx4u/logger";

const logger = createLogger({ fields: { service: "shop" } });

logger.info("Order saved", { orderId: 7, password: "hunter2" });
// {"time":"2026-01-31T09:30:00.000Z","level":"info","message":"Order saved","service":"shop","orderId":7,"password":"[REDACTED]"}

const requestLogger = logger.child({ requestId: "a1" });
requestLogger.error("Payment failed", new Error("card declined"));

try {
    JSON.parse("{");
} catch (error) {
    requestLogger.error("Cannot read the settings", { error });
}
```

To put the request id on every line without passing a logger along, read it from an `AsyncLocalStorage`:

```ts
import { AsyncLocalStorage } from "node:async_hooks";
import { createLogger, formatLogText, LOG_LEVELS } from "@sgx4u/logger";

const requests = new AsyncLocalStorage<{ requestId: string }>();
const isDevelopment = process.env.NODE_ENV === "development";

export const logger = createLogger({
    level: LOG_LEVELS.find((name) => name === process.env.LOG_LEVEL) ?? "info",
    getFields: () => requests.getStore(),
    ...(isDevelopment && {
        format: (entry) => formatLogText({ ...entry, isColored: true }),
    }),
});

requests.run({ requestId: "a1" }, () => {
    logger.info("Started");
});
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Log methods never throw.** When `write`, `format` or `getFields` fails, the line is lost and `onError` is told, also when the promise of an async `write` rejects. By default it prints the error with its secrets hidden; an `onError` of your own gets the error as it was thrown. `createLogger` throws a `RangeError` for an unknown `level`.
- **Secrets are hidden by default.** Values under names such as `password`, `token` or `authorization`, and API keys, tokens and passwords in URLs inside any text. `redaction` adds names and personal data, and `false` turns it off. Add `kinds: ["namedSecret"]` to also hide a value written after a name inside a text, as in `password: hunter2`. A secret of an unusual shape under an ordinary name is not found.
- **Any value is a field.** An error can be the message or the second argument too, as in `promise.catch(logger.error)`, and is written as the field `error`, also when a promise rejects with a plain object. A list or a single value such as a `URL` in place of the fields is written as the field `value`. Errors keep their stack and causes, a `Map` with text keys becomes an object, a `bigint` text, and an object inside itself `"[Circular]"`. `undefined` is left out and replaces nothing. After 10,000 values, `"[Truncated]"` stands for the rest, but all of a value is searched for secrets first, so log a count or an id and not a list of 100,000 records.
- **The console by default.** In Node, `warn`, `error` and `fatal` go to `stderr` and the rest to `stdout`. `write` sends lines elsewhere.
- **Times are UTC.**
- **Made for servers first.** The search for secrets adds about 60 kB, compressed, to a bundle, also with `redaction: false`. That does not matter on a server, but think twice before you ship it to a browser.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/logger/v1/packages/logger/FUNCTIONS.md) lists all 4 in one table; `pnpm functions` writes it and these lines.

- [`createLogger`](https://github.com/sgx4u/toolkit/blob/release/logger/v1/packages/logger/src/create-logger/create-logger.ts) — Makes a logger that writes one line for each event, as JSON or as text, with its values as fields and its secrets hidden.
- [`formatLogJson`](https://github.com/sgx4u/toolkit/blob/release/logger/v1/packages/logger/src/format-log-json/format-log-json.ts) — Writes a log entry as one line of JSON, which log services read.
- [`formatLogText`](https://github.com/sgx4u/toolkit/blob/release/logger/v1/packages/logger/src/format-log-text/format-log-text.ts) — Writes a log entry as text for a person, such as in a terminal while you develop.
- [`LOG_LEVELS`](https://github.com/sgx4u/toolkit/blob/release/logger/v1/packages/logger/src/constants/log-levels.constant.ts) — The names of the levels, from the least to the most serious.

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
