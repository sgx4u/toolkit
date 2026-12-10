<div align="center">
<h1 align="center">⚙️ How @sgx4u/retry Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- `retry({ run, … })` calls `run({ attempt, signal })`; `retries` counts the extra attempts, a returned `Response` is retried when its status is in the preset's list or `shouldRetry` says so, and a thrown `TypeError` or `TimeoutError` is retried.
- `getBackoffDelay` is pure: exponential with a factor and a cap, `"full"` jitter by default, and a `Retry-After` value is a floor that jitter cannot shorten.
- `timeout` and `maximumElapsedTime` bound an attempt and the whole call; `withTimeout` is the same behaviour on its own.
- `createLimiter` is a concurrency cap plus a rolling interval, with a bounded queue.
- `./rate-limit-headers` reads provider headers (`getRateLimitReset`, `getGeminiRetryDelay`) and `createLLMRetry` wraps `retry` with the LLM preset.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import                            | What is there                                                                                                   |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `@sgx4u/retry`                    | `retry`, `createRetry`, `withTimeout`, `getBackoffDelay`, `getRetryAfter`, `isRetryableStatus`, `createLimiter` |
| `@sgx4u/retry/rate-limit-headers` | provider rate-limit headers and `createLLMRetry`                                                                |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/retry/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

<br />

<h2 id="house-rules">🏠 The toolkit's house rules</h2>

- **Universal runtime.** The package avoids Node-only APIs unless it says otherwise, so it runs in browsers, Workers, Deno, Bun and Node.
- **Names.** An abbreviation is written as a word: `parseJson`, `isPan`, `baseUrl`.
- **Small root bundle.** Rarely used parts sit on subpaths, so a caller pays only for what they import.
- **Built from its siblings.** It reuses `@sgx4u/date-time` instead of copying their code.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
