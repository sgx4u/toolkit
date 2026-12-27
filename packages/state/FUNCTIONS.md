# Function reference

Every function `@sgx4u/state` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                            | What it does                                                                 |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`batchUpdates`](./src/batch-updates/batch-updates.ts)                              | Runs several changes and tells each listener once, after the last one.       |
| [`createComputedValue`](./src/create-computed-value/create-computed-value.ts)       | Creates a read-only value worked out from values, stores and state machines. |
| [`createEventEmitter`](./src/create-event-emitter/create-event-emitter.ts)          | Creates an emitter whose event names and payloads are checked by the types.  |
| [`createHistory`](./src/create-history/create-history.ts)                           | Creates a watched value with undo and redo.                                  |
| [`createObservableValue`](./src/create-observable-value/create-observable-value.ts) | Creates a value that tells its listeners when it changes.                    |
| [`createSelector`](./src/create-selector/create-selector.ts)                        | Returns a memoized function from state to derived data.                      |
| [`createStateMachine`](./src/create-state-machine/create-state-machine.ts)          | Creates a flat state machine that moves only along declared transitions.     |
| [`createStore`](./src/create-store/create-store.ts)                                 | Creates a small store for state that several parts of an app share.          |
| [`getNextState`](./src/get-next-state/get-next-state.ts)                            | Returns the state and context after an event, without running a machine.     |
| [`iterateEvents`](./src/iterate-events/iterate-events.ts)                           | Reads the events of an emitter or an `EventTarget` in a `for await` loop.    |
| [`listenOnce`](./src/listen-once/listen-once.ts)                                    | Resolves with the next event of a type that an `EventTarget` sends.          |
| [`persistStore`](./src/persist-store/persist-store.ts)                              | Loads the saved state of a store and saves its changes from then on.         |
