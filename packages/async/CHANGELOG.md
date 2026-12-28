# @sgx4u/async

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - Retries, limits and queues: retry async work and wait for it, put a time limit on it, cancel it, limit how much runs at once and how often, lock a shared resource, batch loads, stop calling a service that keeps failing, run work on a schedule, and read, map, group and merge async iterables.
    - Function wrappers: run a function once, keep its results, debounce, throttle or group its calls, and pass a value through functions.
    - Caches: an in-memory cache with a size, weight and age limit, cached and shared async calls, a value that renews before it expires, a stale-while-revalidate cache and a cache over `localStorage` or another store.
