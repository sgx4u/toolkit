/**
 * A value or a promise of it, for a callback that may be async.
 *
 * Any object with `then` counts as a promise, as it does for `await`.
 *
 * @example
 * type Loader = () => Awaitable<string>;
 */
export type Awaitable<Value> = Value | PromiseLike<Value>;
