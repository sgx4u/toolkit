<div align="center">
<h1 align="center">⚙️ @sgx4u/state ⚙️</h1>

<h3 align="center">A typed event emitter, observable values, a small store, undo history and a flat state machine.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/state` is 12 functions for events and state: a typed emitter, values you can watch, a small store that can save itself, undo and redo, and a flat state machine. Every function is a named export of one entry point, so a bundler keeps only the ones you import. Its only dependency is `@sgx4u/object`.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/state       # pnpm
npm install @sgx4u/state    # npm
yarn add @sgx4u/state       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). Its types need TypeScript 5.7 or newer.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    createEventEmitter,
    createStateMachine,
    createStore,
} from "@sgx4u/state";

const emitter = createEventEmitter<{ saved: { id: number } }>();
const stop = emitter.on("saved", ({ id }) => console.log(id));
emitter.emit("saved", { id: 7 }); // logs 7
stop();

const cart = createStore({ initialState: { items: 0, coupon: "" } });
cart.setState({ coupon: "SPRING" });
cart.getState();
// { items: 0, coupon: "SPRING" }

const request = createStateMachine({
    initialState: "idle",
    states: {
        idle: { on: { start: "loading" } },
        loading: { on: { done: "idle" } },
    },
});
request.send({ type: "start" });
request.getState();
// "loading"
```

With React, a store needs no adapter:

```ts
const items = useSyncExternalStore(cart.subscribe, () => cart.getState().items);
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Saving never breaks a change.** `persistStore` gives every error of the storage and of the saved text to `onError`, and the store keeps its state.
- **Subscribing returns the way out.** `on`, `once`, `onAny` and `subscribe` return a function that removes the listener. No method needs a `this`.
- **One bad listener stops nobody.** Every listener runs. What one throws goes to `onError`; without it the call that made the change throws it afterwards, and several errors come as one `AggregateError`.
- **Async listeners.** A rejected promise goes to `onError` too. Without `onError` it stays unhandled, which ends a Node process. `emitAsync` waits for the listeners and rejects instead.
- **Only changes are reported.** A listener is not told of a value or state equal to the one it last heard of, or had when it subscribed (`Object.is`, or your `isEqual`).
- **Order.** Listeners run in the order they were added. A change made inside a listener of a value reaches the listeners after the current round, so each sees values in order; some may be skipped. Listeners that change a value 10,000 times in a row end with an `Error`.
- **State is not changed in place.** Give a new object; the store and the machine compare references.
- **A wrong limit is a `RangeError`.** `maximumBuffered` and `maximumSize` are positive integers or `Infinity`.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/FUNCTIONS.md) lists all 12 in one table; `pnpm functions` writes it and these lines.

<h3 id="events">Events</h3>

Let parts of an app talk without importing each other.

- [`createEventEmitter`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/create-event-emitter/create-event-emitter.ts) — Creates an emitter whose event names and payloads are checked by the types.
- [`iterateEvents`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/iterate-events/iterate-events.ts) — Reads the events of an emitter or an `EventTarget` in a `for await` loop.
- [`listenOnce`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/listen-once/listen-once.ts) — Resolves with the next event of a type that an `EventTarget` sends.

<h3 id="state">Values and state</h3>

Watch a value change, keep shared state and undo changes.

- [`createObservableValue`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/create-observable-value/create-observable-value.ts) — Creates a value that tells its listeners when it changes.
- [`createComputedValue`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/create-computed-value/create-computed-value.ts) — Creates a read-only value worked out from values, stores and state machines.
- [`createStore`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/create-store/create-store.ts) — Creates a small store for state that several parts of an app share.
- [`persistStore`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/persist-store/persist-store.ts) — Loads the saved state of a store and saves its changes from then on.
- [`createSelector`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/create-selector/create-selector.ts) — Returns a memoized function from state to derived data.
- [`createHistory`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/create-history/create-history.ts) — Creates a watched value with undo and redo.
- [`batchUpdates`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/batch-updates/batch-updates.ts) — Runs several changes and tells each listener once, after the last one.

<h3 id="state-machine">State machine</h3>

Model a flow that may only move along declared steps.

- [`createStateMachine`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/create-state-machine/create-state-machine.ts) — Creates a flat state machine that moves only along declared transitions.
- [`getNextState`](https://github.com/sgx4u/toolkit/blob/release/state/v1/packages/state/src/get-next-state/get-next-state.ts) — Returns the state and context after an event, without running a machine.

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
