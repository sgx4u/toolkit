<div align="center">
<h1 align="center">⚙️ @sgx4u/async ⚙️</h1>

<h3 align="center">Retries, time limits, locks, queues and rate limits for async work, with debounce, throttle, memoize and in-memory or stored caches.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/async` controls when work runs, how often, and whether it has to run again. It is for async work that may fail, hang, overlap or come too fast, and it has no dependencies.

- [Retries, limits and queues](#retries-limits-and-queues): try work again, limit its time, cancel it, lock and queue it, batch loads, and read async iterables.
- [Function wrappers](#function-wrappers): run a function once, keep its results, debounce, throttle or group its calls, and pass a value through several functions.
- [Caches](#caches): keep loaded values in memory or in `localStorage`, with a size limit and an expiry, and share one load between callers.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/async       # pnpm
npm install @sgx4u/async    # npm
yarn add @sgx4u/async       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="retries-limits-and-queues">Retries, limits and queues</h2>

For work that takes time: retry it and wait for it, put a time limit on it, cancel it, limit how much runs at once and how often, lock a shared resource, batch loads, stop calling a service that keeps failing, run it on a schedule, and read, map, group and merge async iterables.

<h3 id="retries-limits-and-queues-usage">💡 Usage</h3>

```ts
import {
    createLimiter,
    createMutex,
    mapAsyncIterable,
    poll,
    retry,
    withTimeout,
} from "@sgx4u/async";

await retry({
    run: async ({ attempt }) => {
        if (attempt < 3) throw new Error("busy");
        return "done";
    },
    baseDelay: 10,
});
// "done"

await withTimeout({ run: async () => "done", timeout: 1000 });
// "done"

await poll({
    run: async () => ({ status: "ready" }),
    shouldStop: (job) => job.status === "ready",
    timeout: 60_000,
});
// { status: "ready" }

const limiter = createLimiter({ concurrency: 2 });
await Promise.all([1, 2, 3].map((id) => limiter({ run: async () => id })));
// [1, 2, 3]

const mutex = createMutex();
await mutex.runExclusive({ run: async () => "one at a time" });
// "one at a time"

const pages = mapAsyncIterable({
    source: ["/a", "/b", "/c"],
    mapper: async (path) => path.length,
    concurrency: 2,
});
for await (const length of pages) console.log(length);
// 2, 2, 2
```

A schedule runs work at the times a function gives, here those of a cron expression:

```ts
import { createSchedule } from "@sgx4u/async";
import { getNextCronRuns } from "@sgx4u/date-time";

const schedule = createSchedule({
    getNextTime: (now) => getNextCronRuns({ schedule: "0 9 * * 1-5", now })![0],
    run: async ({ time }) => console.log("Report of", time),
    onError: ({ error }) => console.error(error),
});
// On shutdown: ends the schedule and waits for a run that is going on.
await schedule.stop();
```

A circuit breaker stops calling a service that keeps failing, and tries it again later:

```ts
import {
    CircuitOpenError,
    createCircuitBreaker,
    withTimeout,
} from "@sgx4u/async";

const payments = createCircuitBreaker({
    failureThreshold: 5,
    openDuration: 30_000,
});
try {
    await payments.run(async () => {
        const response = await withTimeout({
            run: (signal) =>
                fetch("https://payments.example.com/charge", { signal }),
            timeout: 5000,
        });
        // `fetch` resolves for a 503, and only a call that throws has failed.
        if (response.status >= 500) throw new Error(`${response.status}`);

        return response;
    });
} catch (error) {
    if (error instanceof CircuitOpenError) console.log(error.retryAfter);
}
```

<h3 id="retries-limits-and-queues-conventions">📏 Conventions</h3>

- **A promise rejects when the work fails.** A call rejects with the error of the work, unchanged, or with the reason of the abort. A call that runs out of time rejects with a `TimeoutError`, and one that a newer call, `cancel` or `clear` ended rejects with an `AbortError`; `isTimeoutError` and `isAbortError` tell them apart. A loop over an async iterable throws the same errors.
- **Stop with a signal.** Pass an `AbortSignal` to stop a wait, and use the signal `run` receives to stop the work itself.
- **A count that makes no sense is an error.** A `concurrency`, `limit`, `size` or other count that is not a positive integer or `Infinity`, and an `interval` of a limit or an `openDuration` that is not above 0, give a `RangeError`: the limit would silently be another one, or none. A negative or `NaN` wait is `0`, unlike in the [function wrappers](#function-wrappers-conventions).
- **Named single arguments.** `createSemaphore` and `createLatestRunner` take an object with one field, so that `permits` and `run` have a name at the call.

<br />

<h2 id="function-wrappers">Function wrappers</h2>

Give one of these your function and get back one that runs once, runs less often, or remembers its results. `pipe` and `pipeAsync` pass a value through several functions.

<h3 id="function-wrappers-usage">💡 Usage</h3>

```ts
import { debounce, memoize, once, pipe } from "@sgx4u/async";

let count = 0;
const getId = once(() => ++count);
getId(); // 1
getId(); // 1

const square = memoize((value: number) => value * value);
square(3); // 9

const save = debounce({ run: (text: string) => text.length, wait: 500 });
save("a");
save("ab");
save.flush(); // 2

pipe(
    "  Ada Lovelace ",
    (name) => name.trim(),
    (name) => name.split(" "),
    (words) => words.length,
); // 2
```

<h3 id="function-wrappers-conventions">📏 Conventions</h3>

- **Full types.** The function you get back is typed from yours. `once`, `memoize`, `memoizeLatest` and `debounceAsync` have the type of your function, so generics and overloads stay. `debounce`, `throttle`, `throttleByAnimationFrame` and `debounceByKey` return something else than your function does, so they keep its parameter types but not generics, and only the last of its overloads. These all pass `this` on. `collectCalls` takes one item of your list and calls `run` with no `this`.
- **Annotate inline parameters.** A parameter of an inline function you hand to a wrapper needs a type or a default. Without either it is `never`, and the function you get back cannot be called; in `collectCalls` the item is `unknown`.
- **One argument for `memoize`.** Without `getKey`, a function with a second parameter, an optional or defaulted one too, or a rest parameter is refused. Any further argument of a call is ignored, so `list.map(kept)` works.
- **A failure is not kept.** `once`, `memoize` and `memoizeLatest` keep no throw and no rejected promise, so the next call tries again. A thenable that is not a `Promise`, such as some database query builders, is kept like any other value.
- **A time that cannot be right is a `RangeError`.** A `wait` or `interval` below 0 or `NaN`, a `maximumWait` below `wait` and a `maximumSize` that is not a positive integer or `Infinity` are refused. A time over 2147483647 milliseconds, about 24.8 days, is cut to that, so a `wait` or `interval` of `Infinity` still runs.
- **Delayed runs have no caller.** A throw of a run that a timer makes comes out of the timer, and a rejected promise of such a run is not handled for you. Handle errors inside `run`. `debounceAsync` is the exception: its callers get the error.
- **Clean up.** `cancel` drops what waits, as when a component goes away, and `flush` runs it at once, as before a page is left.
- **`memoize` has no limits.** It keeps every result until you clear it. For a size limit, an expiry or an async load, use [Caches](#caches).

<br />

<h2 id="caches">Caches</h2>

Keep computed and fetched values: in memory with a size limit and an expiry, shared between calls that arrive together, served stale while they reload, or in `localStorage`.

<h3 id="caches-usage">💡 Usage</h3>

```ts
import {
    createCache,
    createExpiringValue,
    createStorageCache,
    memoizeAsync,
} from "@sgx4u/async";

// Least recently used, and nothing older than a minute.
const pages = createCache<string, string>({
    maximumSize: 500,
    timeToLive: 60_000,
});
pages.set({ key: "/", value: "<h1>Home</h1>" });
pages.get("/");
// "<h1>Home</h1>"

// One request for callers who arrive together, then cached.
const getUser = memoizeAsync({
    run: async (id: string) => ({ id }),
    timeToLive: 30_000,
});
await getUser("7");
// { id: "7" }

// A token that is renewed a minute before it ends.
const token = createExpiringValue({
    load: async () => ({ accessToken: "abc", expiresIn: 3600 }),
    timeToLive: ({ expiresIn }) => expiresIn * 1000,
    renewBefore: 60_000,
});
await token.get();
// { accessToken: "abc", expiresIn: 3600 }

// Kept across page loads.
const settings = createStorageCache<{ theme: string }>({
    storage: () => localStorage,
    prefix: "app:v1:",
});
await settings.set({ key: "ui", value: { theme: "dark" } });
```

<h3 id="caches-conventions">📏 Conventions</h3>

- **Keys are compared as a `Map` compares them.** For object inputs, pass `getKey`.
- **Time comes from `Date.now`** unless you pass `now`. No function starts a timer.
- **A number that cannot be right is a `RangeError`**, such as a `maximumSize` of 0.
- **A failed load is not cached.** The next call tries again.
- **Presets are one argument.** A least recently used cache is `createCache` with `maximumSize`, and a cache with expiry is `createCache` with `timeToLive`.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for the whole package. What differs is under each topic.

- **One entry point.** Every function is a named export, so a bundler keeps only the ones you import.
- **Times are milliseconds.**
- **The types are the contract.** A function takes what its types say and does not check the type of an argument at run time.
- **Argument shape.** A function that takes one value takes it directly, such as `sleep(200)` or `once(run)`. One that takes several takes one flat object.
- **One process.** Limits, locks and in-memory caches belong to one process. Several servers each have their own.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/FUNCTIONS.md) lists all 45 in one table; `pnpm functions` writes it and these lines.

<h3 id="retries-limits-and-queues-functions">Retries, limits and queues</h3>

<h4 id="retries-limits-and-queues-retries">Retries, polling and schedules</h4>

Try work again, wait for a result, or run work at planned times.

- [`createSchedule`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-schedule/create-schedule.ts) — Runs work at planned times, such as those of a cron expression, until it is stopped.
- [`retry`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/retry/retry.ts) — Calls `run` until it resolves, waiting longer after each failure.
- [`getBackoffDelay`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/get-backoff-delay/get-backoff-delay.ts) — Returns how long to wait before trying again, with exponential backoff.
- [`poll`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/poll/poll.ts) — Calls `run` until its result is the one you wait for, and resolves with it.
- [`createCircuitBreaker`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-circuit-breaker/create-circuit-breaker.ts) — Stops calling a service that keeps failing, and tries it again later.
- [`CircuitOpenError`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/circuit-open-error/circuit-open-error.ts) — The error `createCircuitBreaker` rejects with when it does not make a call, because the service has been failing.

<h4 id="retries-limits-and-queues-waiting">Waiting</h4>

Wait, give way to other work, and wait for several values.

- [`sleep`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/sleep/sleep.ts) — Waits a number of milliseconds.
- [`yieldToEventLoop`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/yield-to-event-loop/yield-to-event-loop.ts) — Gives waiting input and other work a turn before the next line runs.
- [`resolveObject`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/resolve-object/resolve-object.ts) — Awaits every value of an object and resolves with an object of the results.

<h4 id="retries-limits-and-queues-cancellation">Time limits and cancellation</h4>

End a wait, and tell why it ended.

- [`withTimeout`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/with-timeout/with-timeout.ts) — Runs `run` and rejects when it takes longer than `timeout` milliseconds.
- [`raceWithSignal`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/race-with-signal/race-with-signal.ts) — Waits for a promise, but gives up as soon as a signal aborts.
- [`onAbort`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/on-abort/on-abort.ts) — Calls a listener when a signal aborts, also when it already has.
- [`isAbortError`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/is-abort-error/is-abort-error.ts) — Reports whether an error means that work was called off, not that it failed.
- [`isTimeoutError`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/is-timeout-error/is-timeout-error.ts) — Reports whether an error means that work took too long.

<h4 id="retries-limits-and-queues-concurrency">Limits, locks and queues</h4>

Bound how much runs at once and how often.

- [`createLimiter`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-limiter/create-limiter.ts) — Returns a queue that limits how many tasks run at once and how often one starts.
- [`createRateLimiter`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-rate-limiter/create-rate-limiter.ts) — Returns a limiter that answers at once whether a key may do something now.
- [`createQueue`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-queue/create-queue.ts) — Returns a queue of tasks with priorities that can be paused, cleared and waited for.
- [`createSemaphore`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-semaphore/create-semaphore.ts) — Returns a lock that a fixed number of holders can have at the same time.
- [`createMutex`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-mutex/create-mutex.ts) — Returns a lock that one holder can have at a time.
- [`createKeyedMutex`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-keyed-mutex/create-keyed-mutex.ts) — Returns a lock for each key, so that work for one key runs one at a time and work for different keys runs side by side.
- [`createLatestRunner`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-latest-runner/create-latest-runner.ts) — Returns a runner whose newest call calls off the one before it.
- [`createBatcher`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-batcher/create-batcher.ts) — Returns a function that loads one key, and loads the keys of many calls together.

<h4 id="retries-limits-and-queues-iterables">Async iterables</h4>

Read streams, pages and other sources item by item.

- [`toAsyncIterable`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/to-async-iterable/to-async-iterable.ts) — Reads an array, a stream or another source of items as an async iterable.
- [`mapAsyncIterable`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/map-async-iterable/map-async-iterable.ts) — Changes each item of a stream, several at a time if you want.
- [`chunkAsyncIterable`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/chunk-async-iterable/chunk-async-iterable.ts) — Groups the items of a stream into arrays of `size`.
- [`mergeAsyncIterables`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/merge-async-iterables/merge-async-iterables.ts) — Reads several streams at once and gives their items as they arrive.
- [`timeoutAsyncIterable`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/timeout-async-iterable/timeout-async-iterable.ts) — Passes on the items of a stream, and fails when the next one takes too long.
- [`iteratePages`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/iterate-pages/iterate-pages.ts) — Loads the pages of a list one after another, until there is no next cursor.

<h3 id="function-wrappers-functions">Function wrappers</h3>

<h4 id="function-wrappers-once-and-kept-results">Once and kept results</h4>

Run less by keeping what a function returned.

- [`once`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/once/once.ts) — Returns a function that runs on its first call only and gives that first result ever after.
- [`memoize`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/memoize/memoize.ts) — Returns a function that keeps its results, so that the same key runs once.
- [`memoizeLatest`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/memoize-latest/memoize-latest.ts) — Returns a function that keeps the last call only: the same arguments give the same result again.

<h4 id="function-wrappers-rate-control">Rate control</h4>

Delay or limit the runs.

- [`debounce`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/debounce/debounce.ts) — Returns a function that runs only after its calls stop for a while.
- [`debounceAsync`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/debounce-async/debounce-async.ts) — Returns an async function that runs after its calls stop for a while, and settles every waiting call with the result of that run.
- [`debounceByKey`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/debounce-by-key/debounce-by-key.ts) — Returns a function that debounces the calls of each key on their own.
- [`throttle`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/throttle/throttle.ts) — Returns a function that runs at most once per interval, however often it is called.
- [`throttleByAnimationFrame`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/throttle-by-animation-frame/throttle-by-animation-frame.ts) — Returns a function that runs at most once per frame of the screen.
- [`collectCalls`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/collect-calls/collect-calls.ts) — Returns a function that collects the items of many calls and hands them to `run` as one list.

<h4 id="function-wrappers-composition">Composition</h4>

Pass a value through functions.

- [`pipe`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/pipe/pipe.ts) — Passes a value through functions, from the first to the last.
- [`pipeAsync`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/pipe-async/pipe-async.ts) — Passes a value through functions that may be async, from the first to the last, and awaits each one.

<h3 id="caches-functions">Caches</h3>

<h4 id="caches-stores">Stores</h4>

Keep values in memory or in a storage.

- [`createCache`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-cache/create-cache.ts) — Returns an in-memory cache that evicts the entry used longest ago and forgets values that are too old.
- [`createStorageCache`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-storage-cache/create-storage-cache.ts) — Returns a cache that keeps values as JSON, with an expiry, in `localStorage` or any store with `getItem`, `setItem` and `removeItem`.

<h4 id="caches-cached-calls">Cached calls</h4>

Run less work for the same answer.

- [`memoizeAsync`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/memoize-async/memoize-async.ts) — Returns a cached form of an async function: a result is kept by its key, and calls that arrive while it loads share that one load.
- [`shareInFlight`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/share-in-flight/share-in-flight.ts) — Returns a form of an async function in which calls with the same key that arrive while one is running share its promise, so the work runs once.
- [`createExpiringValue`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-expiring-value/create-expiring-value.ts) — Keeps one loaded value, such as an access token, and loads it again shortly before it expires.
- [`createStaleWhileRevalidateCache`](https://github.com/sgx4u/toolkit/blob/release/async/v1/packages/async/src/create-stale-while-revalidate-cache/create-stale-while-revalidate-cache.ts) — Returns a cache that answers at once with a stale value and loads the fresh one in the background.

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
