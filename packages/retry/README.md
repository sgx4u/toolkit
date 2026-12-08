<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="https://github.com/sgx4u/toolkit/blob/develop/logo.svg?raw=true" width="75" alt="SGX4U" />
    </a>

<h1 align="center">🌟 @sgx4u/retry 🌟</h1>

<h3 align="center">Retries async work with backoff, honors Retry-After, and limits call rate.</h3>

<p align="center">
    <a href="../../.github/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=develop&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="../../README.md">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/retry` retries async work with exponential backoff, reads `Retry-After`, bounds each attempt and the whole call, and limits how many calls start. It is built around `AbortSignal`. One import covers the job that otherwise needs a retry package, a timeout package, and a limiter.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/retry       # pnpm
npm install @sgx4u/retry    # npm
yarn add @sgx4u/retry       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). The runtime dependency is `@sgx4u/date-time`, used to read HTTP dates and provider reset durations. Provider header parsing lives on `@sgx4u/retry/rate-limit-headers`, so a caller of `retry` alone does not load the timestamp and duration parsers.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { createLimiter, retry } from "@sgx4u/retry";
import { createLLMRetry } from "@sgx4u/retry/rate-limit-headers";

await retry({
    retries: 2,
    minimumDelay: 200,
    jitter: "none",
    run: async ({ attempt, signal }) => {
        signal.throwIfAborted();
        if (attempt < 2) throw new TypeError("fetch failed");
        return "done";
    },
});

const limiter = createLimiter({
    concurrency: 2,
    maximumCallsPerInterval: 5,
    interval: 1_000,
});
await limiter.schedule(async () => "done");

const client = createLLMRetry({ maximumDelay: 120_000 });
await client.retry({
    run: async ({ attempt }) => {
        if (attempt === 1) return new Response(null, { status: 529 });
        return "done";
    },
});
```

<br />

<h2 id="retrying">🔁 Retrying</h2>

`run` is called with `{ attempt, signal }`. `attempt` starts at 1. The first call is not delayed. `retries` counts the extra attempts, so the default of 3 is four calls at most.

A returned value that is not a `Response` is success. A returned `Response` fails the attempt when `isRetryableStatus` accepts its status for the preset, or when `shouldRetry` returns true. When the attempts run out, the last error is rethrown, or the last `Response` is returned.

The default preset retries 408, 429, 500, 502, 503, and 504. `preset: "llm"` also retries 409 and Anthropic's 529 overloaded status. 403 is not in either list. GitHub uses 403 for some rate limits. `getRateLimitReset` reports that wait, and `createLLMRetry` retries the 403 when a wait is present.

A thrown `TypeError` is retried. That is the error `fetch` uses when the network fails. A `TimeoutError` `DOMException` from the attempt timeout is retried too. Any other thrown value is not, unless `shouldRetry` says so.

Aborting the caller `signal` rejects at once with `signal.reason`, cancels the wait, and aborts the attempt signal. That rejection is never retried.

<br />

<h2 id="backoff">📈 Backoff and Retry-After</h2>

`getBackoffDelay` is pure. The delay before attempt 1 is 0. The delay before attempt 2 is `minimumDelay` (500). Each later attempt multiplies by `factor` (2) and stops at `maximumDelay` (30 seconds).

`jitter` defaults to `"full"`: the wait is `random()` times that capped delay, so it can be shorter. `"equal"` keeps half and randomizes the other half. `"none"` uses the capped delay as it is. Pass `random` to make a test repeatable.

When `respectRetryAfter` is true (the default), a `Retry-After` or `getRetryDelay` number is a minimum. Jitter is added on top of it and cannot shorten it. `maximumDelay` and `maximumElapsedTime` can. A reset of several minutes is shortened to 30 seconds unless you raise `maximumDelay`. That cap is deliberate: a hostile or mistaken header should not stall the caller. Raise it when you trust the provider's reset.

`getRetryAfter` reads `retry-after-ms` as milliseconds, then `Retry-After` as delta-seconds or an HTTP date. A negative number or a date in the past is 0. Malformed text is `undefined`. A string argument is the `Retry-After` value itself, so `"2"` is 2 seconds, not 2 milliseconds.

<br />

<h2 id="timeouts">⏱️ Timeouts and the time budget</h2>

`timeout` aborts the attempt's signal with a `TimeoutError` `DOMException`, the same error `AbortSignal.timeout` produces. `withTimeout` is that behavior on its own, with the timer cleared on every path. A `timeout`, `maximumDelay`, or limiter `interval` above `2147483647` milliseconds (about 24.8 days) throws `RangeError`, because a timer would fire it after 1 millisecond.

`maximumElapsedTime` is the budget from the start of `retry`. A wait is shortened so it ends inside the budget. The sum of the waits does not exceed it. An attempt whose `timeout` would end after the budget does not start. An attempt with no `timeout` can still run past the budget, because its end is not known in advance. If the budget blocks the first attempt, `retry` rejects with `TimeoutError`.

When `run` returns a `Response` that is retried, `retry` cancels that response's body as the next attempt starts, so a stalled connection is freed. The response `retry` returns is never cancelled.

<br />

<h2 id="limiter">🎚️ Limiter</h2>

`createLimiter` is a concurrency cap plus a rolling interval. It is not a token bucket and it has no priority queue. At most `concurrency` tasks run at once, and at most `maximumCallsPerInterval` tasks start in any window of `interval` milliseconds. The queue is first in, first out.

Aborting a queued task removes it and rejects with the signal's reason. A running task gets that abort on the signal passed to it. A full queue rejects with `RangeError`. `pendingCount` and `activeCount` are getters. The timer that wakes a waiting queue is created only while something is waiting, and it is cleared when the queue is idle.

<br />

<h2 id="rate-limit-headers">🚦 Rate-limit headers</h2>

Import provider parsing from the subpath:

```ts
import {
    createLLMRetry,
    getGeminiRetryDelay,
    getRateLimitReset,
} from "@sgx4u/retry/rate-limit-headers";
```

`getRateLimitReset` returns the longest wait any recognized header asks for, and the header it came from.

| Provider     | What is read                                                                                                                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenAI, Groq | `x-ratelimit-reset-requests`, `x-ratelimit-reset-tokens`, and `x-ratelimit-reset-project-tokens` as Go-style durations (`1s`, `6m0s`, `2m59.56s`)                                               |
| Anthropic    | `anthropic-ratelimit-{requests,tokens,input-tokens,output-tokens}-reset` as RFC 3339 timestamps, plus `retry-after` in seconds. A spend-cap 429 sends no such header                            |
| GitHub       | `x-ratelimit-reset` as UTC epoch seconds when `x-ratelimit-remaining` is `0`. A 403 or 429 with GitHub's rate-limit headers but neither that reset nor `Retry-After` waits 60 seconds           |
| IETF         | `RateLimit` and `RateLimit-Policy`. Draft 12 uses `a` (available) and `w` (window seconds). Earlier drafts use `r` and `t`. The wait is the longer of `w` and `t` when the available count is 0 |
| Mistral      | No reset header is documented. Only `Retry-After` is read                                                                                                                                       |

`getGeminiRetryDelay` reads a parsed Gemini 429 body. `error.details` with `@type` `type.googleapis.com/google.rpc.RetryInfo` carries `retryDelay` as a protobuf duration (`"14s"`, `"14.306944957s"`). A `QuotaFailure` whose `quotaId` contains `PerDay` returns `undefined`, meaning do not retry soon. Gemini sends no rate-limit headers.

`createLLMRetry` is `createRetry` with `preset: "llm"` and a delay that is the longest of `Retry-After`, `getRateLimitReset`, a Gemini delay, and the caller's `getRetryDelay`. Pass `readBody` to enable the Gemini body and the Anthropic spend-cap check. It reads failed responses only, and a reader that throws counts as no body. A 429 with no header and a spend-cap error, in an object or a string body, is not retried. Without `readBody`, a headerless 429 is still retried, because the status alone cannot tell those cases apart.

<br />

<h2 id="functions">📘 Functions</h2>

### Root

- [`retry`](./src/retry/retry.md) runs work again after a delay when the attempt fails.
- [`getBackoffDelay`](./src/get-backoff-delay/get-backoff-delay.md) returns the delay before an attempt.
- [`getRetryAfter`](./src/get-retry-after/get-retry-after.md) returns the `Retry-After` delay in milliseconds.
- [`withTimeout`](./src/with-timeout/with-timeout.md) rejects when a timeout elapses.
- [`createLimiter`](./src/create-limiter/create-limiter.md) caps concurrency and how often work starts.
- [`createRetry`](./src/create-retry/create-retry.md) binds defaults for `retry`.
- [`isRetryableStatus`](./src/is-retryable-status/is-retryable-status.md) reports whether a status is retried for a preset.

### `@sgx4u/retry/rate-limit-headers`

- [`getRateLimitReset`](./src/get-rate-limit-reset/get-rate-limit-reset.md) returns the longest wait a recognized header asks for.
- [`getGeminiRetryDelay`](./src/get-gemini-retry-delay/get-gemini-retry-delay.md) reads a Gemini retry delay from a JSON body.
- [`createLLMRetry`](./src/create-llm-retry/create-llm-retry.md) binds the `llm` preset and those provider delays.

<br />

<h2 id="errors">🚧 Errors</h2>

A missing or malformed header returns `undefined`. `isRetryableStatus` returns `false` for a non-integer status.

These functions throw. The message names the argument and the value received.

| Function                                 | Error                     | Why                                                                                                                                                                           |
| ---------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `retry`, `createRetry`, `createLLMRetry` | `TypeError`               | `options` is not an object, or an option has the wrong type.                                                                                                                  |
| `retry`, `createRetry`, `createLLMRetry` | `RangeError`              | A count or a delay is out of range, `minimumDelay` is greater than `maximumDelay`, or `getRetryDelay` returns a value that is not a finite number greater than or equal to 0. |
| `getBackoffDelay`                        | `TypeError`, `RangeError` | An option has the wrong type, a number is out of range, or `minimumDelay` is greater than `maximumDelay`. `random` returning a non-finite number is a `RangeError`.           |
| `getRetryAfter`, `getRateLimitReset`     | `TypeError`, `RangeError` | `now` is not a number, or `now` is not finite.                                                                                                                                |
| `withTimeout`                            | `TypeError`, `RangeError` | `run` is not a function, `signal` is not an `AbortSignal`, or `timeout` is negative or not finite.                                                                            |
| `createLimiter`                          | `TypeError`, `RangeError` | An option has the wrong type, a limit is out of range, or `interval` is missing while `maximumCallsPerInterval` is set.                                                       |
| `limiter.schedule`                       | `TypeError`               | `task` is not a function, or the per-call options are not an object.                                                                                                          |
| `limiter.schedule`                       | `RangeError`              | The queue is already full. The promise rejects.                                                                                                                               |

A caller abort rejects with `signal.reason`. A timeout rejects with a `TimeoutError` `DOMException`.

<br />

<h2 id="configuration">⚙️ Configuration</h2>

`createRetry(options)` returns `{ retry }`. A value on a single call replaces the stored one. Instances do not share option objects, and creating one does not change `retry` imported from the package root.

`createLLMRetry(options)` is the same shape with `preset` forced to `"llm"` and provider delays applied. It lives on the `rate-limit-headers` subpath.

### `retries`

- **Default:** `3`

### `minimumDelay`

- **Default:** `500`

### `maximumDelay`

- **Default:** `30000`

### `factor`

- **Default:** `2`

### `jitter`

- **Default:** `"full"`

### `respectRetryAfter`

- **Default:** `true`

### `preset`

- **Default:** `"default"` for `createRetry`. `createLLMRetry` uses `"llm"`.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. The same source runs in browsers, workers, Deno, Bun, and Node. It uses `setTimeout`, `clearTimeout`, `AbortController`, `AbortSignal`, the `Response` and `Headers` shapes, and `Date`. It does not import Node built-ins.

<br />

<h2 id="later">🧭 Possible later subpaths</h2>

Not in this version: a token bucket, a budget mode that paces calls from remaining-token headers, a priority queue, a circuit breaker, a bulkhead, hedged requests, a distributed or persisted limiter, decorators, and a `fetch` wrapper that owns the request. Callers pass `run`.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh
