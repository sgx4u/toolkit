# Function reference

Every function `@sgx4u/error` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                            | What it does                                                                                                                          |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| [`assertNever`](./src/assert-never/assert-never.ts)                                 | Throws on a value that should be impossible, so that a `switch` that misses a case does not compile.                                  |
| [`attempt`](./src/attempt/attempt.ts)                                               | Runs a function and returns what it gave, or what it threw, as a result instead of throwing.                                          |
| [`attemptAsync`](./src/attempt-async/attempt-async.ts)                              | Waits for a promise, or for an async function, and resolves with its value or its error as a result instead of rejecting.             |
| [`combineResults`](./src/combine-results/combine-results.ts)                        | Turns many results into one: all the values, or the errors of what failed.                                                            |
| [`createErrorClass`](./src/create-error-class/create-error-class.ts)                | Creates an error class with a fixed `name` and `code` and typed `details`.                                                            |
| [`deserializeError`](./src/deserialize-error/deserialize-error.ts)                  | Rebuilds an `Error` from the data `serializeError` writes, such as after `JSON.parse`.                                                |
| [`ensure`](./src/ensure/ensure.ts)                                                  | Returns a value that is not `null` or `undefined`, and throws otherwise, so that a missing value can be refused inside an expression. |
| [`findCause`](./src/find-cause/find-cause.ts)                                       | Returns the first error in a cause chain that is of a class or passes a test, such as the database error under the error of an ORM.   |
| [`flattenAggregateError`](./src/flatten-aggregate-error/flatten-aggregate-error.ts) | Lists every error inside an `AggregateError`, also inside the ones nested in it, such as after `Promise.any` rejects.                 |
| [`formatError`](./src/format-error/format-error.ts)                                 | Writes an error with its causes as lines of text, for a log or a terminal.                                                            |
| [`getErrorCauses`](./src/get-error-causes/get-error-causes.ts)                      | Lists an error and its chain of causes, the outer error first.                                                                        |
| [`getErrorMessage`](./src/get-error-message/get-error-message.ts)                   | Returns a readable message for any thrown value or error body of an API.                                                              |
| [`invariant`](./src/invariant/invariant.ts)                                         | Throws an `Error` with the message when a condition is not true, and narrows the type for the code after it when it is.               |
| [`isErrorWithCode`](./src/is-error-with-code/is-error-with-code.ts)                 | Tells whether a value is an error with a text or number `code`, such as `ENOENT` from Node or `23505` from a database.                |
| [`serializeError`](./src/serialize-error/serialize-error.ts)                        | Writes an error as JSON-safe data, for a log, a queue or an answer, with its causes and aggregated errors.                            |
| [`toError`](./src/to-error/to-error.ts)                                             | Turns any thrown value into an `Error`.                                                                                               |
| [`unwrap`](./src/unwrap/unwrap.ts)                                                  | Returns the value of a success, and throws the error of a failure.                                                                    |
